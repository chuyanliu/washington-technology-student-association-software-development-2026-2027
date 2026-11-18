import { MLNode, type RawMLNode } from "./MLNode.ts";
import { CMLAttributeShapes } from "./CMLAttributeShapes.ts";

export class CMLNode<S extends keyof typeof CMLAttributeShapes> extends MLNode<typeof CMLAttributeShapes, S> { 
    constructor(name: S, rawNode: RawMLNode) {
        super(name, rawNode, CMLAttributeShapes);
    }
}