import { MLNode, type RawMLNode } from "../MLNode.ts";
import { defineComponent, h, type Component, type VNode } from 'vue';
import DOMPurify from 'dompurify';
import { encapsulateZod } from "../utils/encapsulateZod.ts";
import { PMLNode } from "../PMLNode.ts";
import { PMLNodeRendererMap } from "./PMLNodeRendererMap.ts";
import { toIntermediate, type StringifiableIntermediateNode, type ParsedIntermediateNode } from "../utils/intermediateNode.ts";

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
    console.log(pmlNode)
    return defineComponent({
        setup() {
            return () => {
                if (!pmlNode) return null;
                return Array.from(pmlNode?.childNodes ?? []).map(toIntermediate).map(renderForTextFrame);
            }
        }
    });
    
}

function renderForTextFrame(child: ParsedIntermediateNode): VNode | string | null {
    if (!child) return null;
    if (typeof child === 'string') {
        return child;
    }
    if (child.raw instanceof Element) {
        const clean = (DOMPurify.sanitize(child.raw.outerHTML, {
            RETURN_DOM: true,
            ALLOWED_TAGS: ([
                'div', 'span', 'p', 'b', 'strong', 'i', 'u', 'em', 'ul', 'ol', 'li', 'a', 'img', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'tfoot'
            ] as (keyof HTMLElementTagNameMap)[]),
            ALLOWED_ATTR: [
                'class', 'id', 'title', 'href', 'src', 'alt', 'width', 'height'
            ]
        }) as Element).firstElementChild;

        if (!clean) return null;

        return h(clean.tagName, {
            innerHTML: clean.innerHTML
        });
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
    console.log('try render', mlNode);

    if (!mlNode) return [];
    const parsed = encapsulateZod(() => {
        return toIntermediate(mlNode instanceof MLNode ? mlNode.getRawNode() : mlNode);
    });

    const result = parsed.result;
    if (!result || parsed.errors.length) {
        console.error('errors while rendering PML nodes', parsed.errors);
        return [];
    }

    if (!result || typeof result !== 'object' || !result.children) return [];

    const finalChildren: (VNode | string | null)[] = [];
    for (const child of result.children) {
        if (!child || typeof child !== 'object' || !child.children) continue;

        console.log('try render page content', child)
        if (child.tag === 'NodeFrame') {
            finalChildren.push(...Array.from(child.children).map(renderForNodeFrame));
        } else if (child.tag === 'TextFrame') {
            finalChildren.push(...Array.from(child.children).map(renderForTextFrame));
        }
    }

    return finalChildren.filter(Boolean);
}