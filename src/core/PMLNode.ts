import { MLNode, type RawMLNode } from "./MLNode.ts";
import { PMLAttributeShapes, PMLNodes } from "./PMLAttributeShapes.ts";
import { defineComponent, h, type Component, type VNode } from 'vue';
import { encapsulateZod } from "./utils/encapsulateZod.ts";
import DOMPurify from 'dompurify';

export class PMLNode<S extends keyof typeof PMLAttributeShapes> extends MLNode<typeof PMLAttributeShapes, S> {
    constructor(name: S, rawNode: RawMLNode) {
        super(name, rawNode, PMLAttributeShapes);
    }
}

export function makePMLChildRenderer(pmlNode?: PMLNode<any> | RawMLNode) {
    return defineComponent({
        setup() {
            return () => {
                if (!pmlNode) return null;
                return encapsulateZod(() => {
                    return Array.from((pmlNode instanceof MLNode ? pmlNode.getRawNode() : pmlNode)?.childNodes ?? []).map(toIntermediate).map(render);
                }).result;
            }
        }
    });
}

function sanitizeElement(element: Element): Element | null {
    const clean = DOMPurify.sanitize(element.outerHTML, {
        RETURN_DOM: true,
        ALLOWED_TAGS: ([
            'div', 'span', 'p', 'b', 'strong', 'i', 'u', 'em', 'ul', 'ol', 'li', 'a', 'img', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'tfoot'
        ] as (keyof HTMLElementTagNameMap)[]),
        ALLOWED_ATTR: [
            'class', 'id', 'title', 'href', 'src', 'alt', 'width', 'height'
        ]
    }) as Element;

    console.log(element, clean);
    return clean.firstElementChild;
}

export type IntermediateNode = {
    raw?: Element | Node;
    tag: string;
    attributes?: Record<string, string>;
    children?: IntermediateNode[]
} | string | null;

function toIntermediate(node: Element | Node): IntermediateNode {
    switch (node.nodeType) {
        case Node.TEXT_NODE:
            return node.nodeValue ?? '';
        case Node.ELEMENT_NODE:
            // const s = sanitizeElement(node as Element);
            // if (!s) return null;
            const s = node;

            return {
                raw: s,
                tag: s.nodeName as string,
                attributes: s instanceof Element ? Array.from(s.attributes).reduce((a, b) => { a[b.name] = b.value; return a; }, {} as Record<string, string>) : undefined,
                children: Array.from(s.childNodes).map(toIntermediate).filter(Boolean)
            };
        case Node.COMMENT_NODE:
            return null;
        default:
            return {
                tag: 'Unknown',
                children: [`Unknown element type: ${node.nodeName}`]
            }
    }
}

function render(node: IntermediateNode): VNode | string | null {
    if (!node) return null;

    if (typeof node === 'string') return node;

    let _node = null;
    let component: keyof HTMLElementTagNameMap | Component = node.tag as keyof HTMLElementTagNameMap;
    if (Object.hasOwn(PMLNodes, node.tag)) {
        component = PMLNodes[node.tag as keyof typeof PMLNodes] as Component;
        node.raw && (_node = new PMLNode(node.tag as any, node.raw as RawMLNode));
        console.log('RAW', node.raw);
    }

    return h(
        component,
        _node !== null ? { attributes: (node.attributes ?? {}), _node } : (node.attributes ?? {}),
        { default: () => _node !== null ? [] : node.children?.map?.(render) }
    );
}