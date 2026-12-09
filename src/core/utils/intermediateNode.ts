type BaseIntermediateNode<T> = {
    tag: string;
    attributes?: Record<string, string>;
    children?: T
};

export type StringifiableIntermediateNode =
    BaseIntermediateNode<StringifiableIntermediateNode[]> &
    {
        /** set this value instead of innerHTML when self closing tags must be explicitly defined */
        reserializeWithXMLCompatibility?: string;

        /** defined the raw inner html of the content to be stringified */
        innerHTML?: string
    } | string | null;

export type ParsedIntermediateNode =
    BaseIntermediateNode<ParsedIntermediateNode[]> &
    { raw?: Element | Node; } | string | null;

/** @returns the intermediate tree representation of the given Element or Node */
export function toIntermediate(node: Element | Node): ParsedIntermediateNode {
    switch (node.nodeType) {

        // text nodes get returned as strings
        case Node.TEXT_NODE:
            return node.nodeValue ?? null;

        // elements get object representations
        case Node.ELEMENT_NODE:
            const s = node;

            return {
                // raw node reference is preserved
                raw: s,

                // tag is preserved for future stringification
                tag: s.nodeName as string,

                // attributes are handled according to the runtime type
                attributes: s instanceof Element ?
                    // element instances have their attribute nodes extracted and stored in an object
                    Array.from(s.attributes).reduce((a, b) => { a[b.name] = b.value; return a; }, {} as Record<string, string>) :
                    // non element instances have their attributes ignored
                    undefined,

                // children are recursively parsed
                children: Array.from(s.childNodes).map(toIntermediate).filter(Boolean)
            };

        // comments are ignored
        case Node.COMMENT_NODE:
            return null;

        // any unknown foreign node is noted
        default:
            return {
                tag: 'Unknown',
                children: [`Unknown element type: ${node.nodeName}`]
            }
    }
}

const xmlSerializer = new XMLSerializer();

/** @returns the XML representation of a given IntermediateNode */
export function stringifyIntermediate(node: StringifiableIntermediateNode): string {
    // if the node does not exist, then return an empty string to terminate this branch
    if (node === null) return '';

    // if a node is just a string, then return the escaped version of it
    if (typeof node === 'string') return escapeText(node);

    // convert key-value pair attributes to flat attribute list string
    const attributes = Object.entries(node.attributes ?? {}).map(([key, value]) => ` ${key}="${escapeAttribute(value)}"`).join('');

    // fill with innerHTML override OR recursively stringify children
    const children = node.innerHTML ??
        (node.reserializeWithXMLCompatibility ?
            // triggers the builting browser XML serializer api when requested
            Array.from((() => {
                // temporary wrapper element for content serialization
                const div = document.createElement('div');
                div.innerHTML = node.reserializeWithXMLCompatibility!;
                return div.childNodes;
            })()).map((n) => xmlSerializer.serializeToString(n)).join('') :

            // otherwise just stringify the children
            (node.children ?? []).map(stringifyIntermediate).join(''));

    // self closing tags are automatically added if a node has no children or text
    if (children.length === 0) return `<${node.tag}${attributes}/>`;

    // return the serialized xml node string
    return `<${node.tag}${attributes}>${children}</${node.tag}>`;
}

/** @returns the HTML entity escaped version of the given input string */
function escapeText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** @returns the HTML attribute escaped version of the given input string */
function escapeAttribute(value: string): string {
    return escapeText(value).replace(/'/g, '&quot;').replace(/'/g, '&apos;');
}
