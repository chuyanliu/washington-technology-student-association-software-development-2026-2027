const parser = new DOMParser();

export function parseXML(text: string) {
    return parser.parseFromString(text, 'text/xml');
}