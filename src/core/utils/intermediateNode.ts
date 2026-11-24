type BaseIntermediateNode<T> = {
    tag: string;
    attributes?: Record<string, string>;
    children?: T
};

export type StringifiableIntermediateNode = BaseIntermediateNode<StringifiableIntermediateNode[]> & { copyChildrenFromHTML?: string; innerHTML?: string } | string | null;

export type ParsedIntermediateNode = BaseIntermediateNode<ParsedIntermediateNode[]> & { raw?: Element | Node; } | string | null;

export function toIntermediate(node: Element | Node): ParsedIntermediateNode {
    switch (node.nodeType) {
        case Node.TEXT_NODE:
            return node.nodeValue ?? null;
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

const xmlSerializer = new XMLSerializer();

export function stringifyIntermediate(node: StringifiableIntermediateNode): string {
    if (node === null) return '';

    if (typeof node === 'string') return escapeText(node);

    const attributes = Object.entries(node.attributes ?? {}).map(([key, value]) => ` ${key}="${escapeAttribute(value)}"`).join('');
    const children = node.innerHTML ??
        (node.copyChildrenFromHTML ?
            Array.from((() => { const div = document.createElement('div'); div.innerHTML = node.copyChildrenFromHTML!; return div.childNodes })()).map((n) => xmlSerializer.serializeToString(n)).join('') :
            (node.children ?? []).map(stringifyIntermediate).join(''));

    if (children.length === 0) return `<${node.tag}${attributes}/>`;

    return `<${node.tag}${attributes}>${children}</${node.tag}>`;
}

function escapeText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttribute(value: string): string {
    return escapeText(value).replace(/'/g, '&quot;').replace(/'/g, '&apos;');
}
