import { CMLAttributeShapes } from "./CMLAttributeShapes.ts";
import z from "zod";

type RawCMLNode = Element | HTMLElement;

export class CMLNode<K extends keyof typeof CMLAttributeShapes> {
    private rawNode;
    public attributes: z.infer<typeof CMLAttributeShapes[K]>;
    constructor(name: K, rawNode: RawCMLNode) {
        this.rawNode = rawNode;
        try {
            this.attributes = CMLAttributeShapes[name].parse(this.getAttributes()) as z.infer<typeof CMLAttributeShapes[K]>;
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

