export type IntermediateTags = 'Lesson' | 'LessonSlide' | 'Pedigree' | 'Paragraph' | 'Unknown';
export type IntermediateNode = {
    type: IntermediateTags;
    attributes?: Record<string, string>;
    children?: IntermediateNode[]
} | string;

const parser = new DOMParser();

export function toIntermediateTree(text: string): IntermediateNode {
    const doc = parser.parseFromString(text, 'text/xml');
    if (doc.querySelector('parsererror')) return { type: 'Lesson' };

    (window as any).doc = doc;

    function toIntermediate(node: Element | Node): IntermediateNode {
        switch (node.nodeType) {
            case Node.TEXT_NODE:
                return node.nodeValue?.trim?.() ?? '';
            case Node.ELEMENT_NODE:
                return {
                    type: node.nodeName as IntermediateTags,
                    attributes: node instanceof Element ? Array.from(node.attributes).reduce((a, b) => { a[b.name] = b.value; return a; }, {} as Record<string,string>) : undefined,
                    children: Array.from(node.childNodes).map(toIntermediate).filter(Boolean)
                };
            default:
                return {
                    type: 'Unknown',
                    children: [`Unknown element type: ${node.nodeName}`]
                }
        }
    }
    return toIntermediate(doc.documentElement);
}