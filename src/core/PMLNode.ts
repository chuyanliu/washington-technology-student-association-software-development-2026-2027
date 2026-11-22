import { MLNode, type RawMLNode } from "./MLNode.ts";
import { PMLAttributeShapes } from "./PMLAttributeShapes.ts";

export class PMLNode<S extends keyof typeof PMLAttributeShapes> extends MLNode<typeof PMLAttributeShapes, S> {
    constructor(name: S, rawNode: RawMLNode) {
        super(name, rawNode, PMLAttributeShapes);
    }
}