import { Filter } from "bad-words";
import DOMPurify from 'dompurify';
import { defineComponent, h, type Component, type VNode } from 'vue';
import { MLNode, type RawMLNode } from "../MLNode.ts";
import { PMLNode } from "../PMLNode.ts";
import { encapsulateZod } from "../utils/encapsulateZod.ts";
import { toIntermediate, type ParsedIntermediateNode } from "../utils/intermediateNode.ts";
import { PMLNodeRendererMap } from "./PMLNodeRendererMap.ts";

// add custom URL filter
DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (node.tagName.toLowerCase() === 'a' && data.attrName === 'href') {
        // deny all javascript: protocols
        if (/^javascript:/i.test(data.attrValue.trim())) {
            data.keepAttr = false;
        }
    } 
    // allow only data:image urls. videos and other media are NOT permitted.
    else if (!/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(data.attrValue)) {
        data.keepAttr = false;
    }
});

export enum SerializedFrameTag {
    NodeFrame = 'NodeFrame',
    TextFrame = 'TextFrame'
}

/** @returns a rendered vue component from a Page CMLNode and its content frames */
export function makePMLChildRenderer(pmlNode?: RawMLNode) {
    return defineComponent({
        setup() {
            return () => {
                // if no node was provided, do not render
                if (!pmlNode) return null;

                const rendered = renderMLNode(pmlNode);
                return rendered;
            }
        }
    });
}

/** @returns a safely rendered text wrapper vue component from any PMLNode that contains user-entered HTML */
export function makePMLTextRenderer(pmlNode?: RawMLNode) {
    return defineComponent({
        setup() {
            return () => {
                // if no node was provided, do not render
                if (!pmlNode) return null;

                return Array.from(pmlNode?.childNodes ?? []).map(toIntermediate).map(renderForTextFrame);
            }
        }
    });

}

const profanity = new Filter();

/** @returns a sanitized and filtered VNode from a given ParsedIntermediateNode */
function renderForTextFrame(child: ParsedIntermediateNode): VNode | string | null {
    // if no child exists, do not render
    if (!child) return null;

    if (typeof child === 'string') {
        // empty strings are returned verbatim
        if (child.length === 0) return child;

        // whitespace (\n, \t, " ", etc...) are preserved
        if (child.trim().length === 0) {
            return child;
        }

        // otherwise, remove profanity
        return profanity.clean(child);
    }

    // ensure that the raw element is available
    // (browser environment only check)
    if (child.raw instanceof Element) {

        // use the trusted library to sanitize the html
        // removes dangerous XSS attacks like scripts or javascript links
        // preserves desired appearance set by the course author
        const clean = (DOMPurify.sanitize(child.raw.outerHTML, {
            RETURN_DOM: true,

            // only allow trusted tags, no scripts
            ALLOWED_TAGS: ([
                'div', 'span',
                'p', 'b', 'strong', 'i', 'u', 'em',
                'ul', 'ol', 'li',
                'a', 'img',
                'br', 'hr',
                'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
                'table', 'thead', 'tbody', 'tr', 'td', 'th', 'tfoot',
                'code', 'pre',
                'blockquote',
            ] as (keyof HTMLElementTagNameMap)[]),

            // only allow certain attributes which are inherantly inert.
            // style is permitted since AutumnNote applies it for formatting
            ALLOWED_ATTR: ['class', 'title', 'href', 'src', 'alt', 'width', 'height', 'style'],

            // urls attributes are handled by custom hook at top of file
            // ALLOWED_URI_REGEXP: /.*/
        }) as HTMLBodyElement);

        // DOMPurify always returns an HTMLBodyElement instance
        // only has one child, so we select the first child
        const root = clean.firstElementChild;

        // if no first child exists, interpret as failed parse, do not render
        if (!root) return null;

        // walk through all text nodes
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let current: Node | null = null;
        while ((current = walker.nextNode())) {
            // ensures that all text is profanity free
            current.nodeValue = profanity.clean(current.nodeValue ?? '');
        }

        // construct a VNode which has the exact same tag and styles as the cleaned DOM Node
        return h(
            root.tagName.toLowerCase(),
            {
                // set properties from an array for simplicity
                ...Object.fromEntries([
                    // inherit all attributes from the cleaned root
                    ...Array.from(root.attributes).map(attribute => [attribute.name, attribute.value]),
                ]),

                // cleaned content is preserved
                innerHTML: root.innerHTML
            }
        );
    }

    // if no raw node exists, do not render
    return null;
}

/** @returns the vue component renderer associated with the node rendering handler in PMLNodeRendererMap */
function renderForNodeFrame(child: ParsedIntermediateNode): VNode | string | null {
    return encapsulateZod(() => {
        if (!child || typeof child !== 'object') return null;

        let _node = null;
        let component: Component | null = null;

        // make sure this custom node has a renderer handler
        if (Object.hasOwn(PMLNodeRendererMap, child.tag)) {

            // if so, store the handler in component
            component = PMLNodeRendererMap[child.tag as keyof typeof PMLNodeRendererMap] as Component;

            // ensure that the raw node exists
            if (child.raw) {
                // provide the component with the parsed raw node for easy attribute access
                _node = new PMLNode(child.tag as any, child.raw as RawMLNode);
            }
        }

        // if no component was matched, then do not render
        if (!component) {
            console.warn(`invalid node frame element "${child.tag}"`, child);
            return null;
        };

        // return the component instance with applied attributes and the parsed node provided
        return h(component, { attributes: (child.attributes ?? {}), _node });
    }).result ?? null;
}

/** @returns the processed children ready for rendering when given a raw Page CMLNode */
function renderMLNode(mlNode?: RawMLNode): (VNode | string | null)[] {
    // if the node does not exist, do not render
    if (!mlNode) return [];

    // safely convert the raw node into intermediate tree
    const parsed = encapsulateZod(() => {
        return toIntermediate(mlNode instanceof MLNode ? mlNode.getRawNode() : mlNode);
    });

    // log any errors into the console
    // do not render the node if errors are thrown
    const result = parsed.result;
    if (!result || parsed.errors.length) {
        console.error('errors while parsing PML nodes', parsed.errors);
        return [];
    }

    // ensure that the result exists and is valid before continuing to renderer
    if (!result || typeof result !== 'object' || !result.children) return [];

    const finalChildren: (VNode | string | null)[] = [];

    // the direct children of a Page CML node will only ever be frames
    for (const child of result.children) {

        // if the prerequisites for a frame are not met, then skip render
        if (!child || typeof child !== 'object' || !child.children) continue;

        // if it's a node frame, then use the node frame child renderer
        if (child.tag === SerializedFrameTag.NodeFrame) {
            finalChildren.push(...Array.from(child.children).map(renderForNodeFrame));
        }
        // if it's a text frame, then use the text frame child renderer
        else if (child.tag === SerializedFrameTag.TextFrame) {

            // prepare processed child list
            const children = Array.from(child.children ?? []);

            let lastText: string | null = null;
            while (children.length && (!lastText || lastText.length === 0)) {
                // cache last child entry
                const last = children.at(-1);

                // if the last child's text content does not exist...
                lastText = typeof last === 'string' ? last : last?.raw?.textContent ?? '';
                if (!lastText.length) {

                    // then remove the trailing empty paragraph
                    children.pop();
                }
            }

            // finally use the text frame child renderer on the processed child list
            finalChildren.push(...children.map(renderForTextFrame));
        }
    }

    // only return valid child entries
    return finalChildren.filter(Boolean);
}