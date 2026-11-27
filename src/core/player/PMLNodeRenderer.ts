import { MLNode, type RawMLNode } from "../MLNode.ts";
import { defineComponent, h, type Component, type VNode } from 'vue';
import DOMPurify from 'dompurify';
import { encapsulateZod } from "../utils/encapsulateZod.ts";
import { PMLNode } from "../PMLNode.ts";
import { PMLNodeRendererMap } from "./PMLNodeRendererMap.ts";
import { toIntermediate, type ParsedIntermediateNode } from "../utils/intermediateNode.ts";
import { Filter } from "bad-words";

export enum SerializedFrameTag {
    NodeFrame = 'NodeFrame',
    TextFrame = 'TextFrame'
}

export function makePMLChildRenderer(pmlNode?: RawMLNode) {
    return defineComponent({
        setup() {
            return () => {
                if (!pmlNode) return null;
                const rendered = renderMLNode(pmlNode);
                return rendered;
            }
        }
    });
}

export function makePMLTextRenderer(pmlNode?: RawMLNode) {
    return defineComponent({
        setup() {
            return () => {
                if (!pmlNode) return null;
                return Array.from(pmlNode?.childNodes ?? []).map(toIntermediate).map(renderForTextFrame);
            }
        }
    });

}

const profanity = new Filter();

function renderForTextFrame(child: ParsedIntermediateNode): VNode | string | null {
    if (!child) return null;
    if (typeof child === 'string') {
        return child;
    }
    if (child.raw instanceof Element) {
        const clean = (DOMPurify.sanitize(child.raw.outerHTML, {
            RETURN_DOM: true,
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
            ALLOWED_ATTR: ['class', 'title', 'href', 'src', 'alt', 'width', 'height', 'style'],
            ALLOWED_URI_REGEXP: /^data:image\/(?:png|jpeg|gif|webp);base64,/i
        }) as HTMLBodyElement);

        const root = clean.firstElementChild;

        if (!root) return null;

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let current: Node | null = null;
        while ((current = walker.nextNode())) {
            current.nodeValue = profanity.clean(current.nodeValue ?? '');
        }

        // construct a VNode which has the exact same tag and styles as the cleaned DOM Node
        return h(
            root.tagName.toLowerCase(),
            Object.fromEntries([
                ...Array.from(root.attributes).map(attribute => [attribute.name, attribute.value]),
                ['innerHTML', root.innerHTML]
            ])
        );
    }
    return null;
}

function renderForNodeFrame(child: ParsedIntermediateNode): VNode | string | null {
    return encapsulateZod(() => {
        if (!child || typeof child !== 'object') return null;

        let _node = null;
        let component: Component | null = null;
        if (Object.hasOwn(PMLNodeRendererMap, child.tag)) {
            component = PMLNodeRendererMap[child.tag as keyof typeof PMLNodeRendererMap] as Component;
            if (child.raw) {
                _node = new PMLNode(child.tag as any, child.raw as RawMLNode);
            }
        }

        if (!component) {
            console.warn(`invalid node frame element "${child.tag}"`, child);
            return null;
        };

        return h(component, { attributes: (child.attributes ?? {}), _node });
    }).result ?? null;
}

function renderMLNode(mlNode?: RawMLNode): (VNode | string | null)[] {
    if (!mlNode) return [];
    const parsed = encapsulateZod(() => {
        return toIntermediate(mlNode instanceof MLNode ? mlNode.getRawNode() : mlNode);
    });

    const result = parsed.result;
    if (!result || parsed.errors.length) {
        console.error('errors while parsing PML nodes', parsed.errors);
        return [];
    }

    if (!result || typeof result !== 'object' || !result.children) return [];

    const finalChildren: (VNode | string | null)[] = [];
    for (const child of result.children) {
        if (!child || typeof child !== 'object' || !child.children) continue;

        if (child.tag === SerializedFrameTag.NodeFrame) {
            finalChildren.push(...Array.from(child.children).map(renderForNodeFrame));
        } else if (child.tag === SerializedFrameTag.TextFrame) {
            const array = Array.from(child.children ?? []);

            let lastText: string | null = null;
            while (array.length && (!lastText || lastText.length === 0)) {
                const last = array.at(-1);
                lastText = typeof last === 'string' ? last : last?.raw?.textContent ?? '';
                if (!lastText.length) {
                    array.pop();
                }
            }
            finalChildren.push(...array.map(renderForTextFrame));
        }
    }

    return finalChildren.filter(Boolean);
}