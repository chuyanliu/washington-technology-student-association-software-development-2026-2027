<template>
    <div>{{ page.attributes.name }}</div>
    <div class="pageRenderer__wrapper">
        <component :is="Component"></component>
    </div>
</template>

<script setup lang="ts">
import type { CMLNode } from '@/core/CMLNode';
import { PMLNodes } from '@/core/PMLNodes.ts';
import { defineComponent, h, type Component, type VNode } from 'vue';

const props = defineProps<{ page: CMLNode<'Page'> }>();

const Component = defineComponent({
    setup() {
        return () => Array.from(props.page.getRawNode().childNodes).map(toIntermediate).map(render);
    }
});

export type IntermediateNode = {
    tag: string;
    attributes?: Record<string, string>;
    children?: IntermediateNode[]
} | string | null;

function toIntermediate(node: Element | Node): IntermediateNode {
    switch (node.nodeType) {
        case Node.TEXT_NODE:
            return node.nodeValue?.trim?.() ?? '';
        case Node.ELEMENT_NODE:
            return {
                tag: node.nodeName as string,
                attributes: node instanceof Element ? Array.from(node.attributes).reduce((a, b) => { a[b.name] = b.value; return a; }, {} as Record<string, string>) : undefined,
                children: Array.from(node.childNodes).map(toIntermediate).filter(Boolean)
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

    let component: keyof HTMLElementTagNameMap | Component = 'div';
    if (Object.hasOwn(PMLNodes, node.tag)) {
        component = PMLNodes[node.tag as keyof typeof PMLNodes] as Component;
    }

    return h(component, node.attributes ?? {}, node.children?.map?.(render));
}
</script>