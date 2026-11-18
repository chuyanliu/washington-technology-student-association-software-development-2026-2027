import z from "zod";

export type RawMLNode = Element | HTMLElement;

export class MLNode<S extends Record<string, z.ZodType>, K extends keyof S> {
    private rawNode;
    public attributes: z.infer<S[K]>;
    constructor(name: K, rawNode: RawMLNode, shapes: S) {
        this.rawNode = rawNode;
        try {
            this.attributes = shapes[name].parse(this.getAttributes()) as z.infer<S[K]>;
        } catch (e) {
            (e as any)._cmlNode = this;
            throw e;
        }
    }
    getAttributes() {
        return Array.from(this.rawNode.attributes).reduce((a, b) => { a[b.name] = b.value; return a; }, {} as Record<string, string>);
    }
    getRawNode() {
        return this.rawNode;
    }
}

