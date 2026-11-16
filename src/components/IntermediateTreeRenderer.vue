<template>
    <component v-is="Component"></component>
</template>

<script lang="ts" setup>
import type { IntermediateNode } from '@/core/IntermediateTreeGenerator.ts';
import { defineComponent, h, type VNode } from 'vue';

const props = defineProps<{
    node: IntermediateNode
}>();

const Component = defineComponent({
    setup() {
        return () => render(props.node);
    }
})

function render(node: IntermediateNode): VNode | string {
    if (typeof node === 'string') return node;

    let component = 'div';

    return h(component, node.attributes ?? {}, node.children?.map?.(render));
}
</script>