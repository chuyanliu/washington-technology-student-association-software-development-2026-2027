<template>
    <div class="pageRenderer__wrapper">
        <template v-if="page">
            <component :is="Component"></component>
        </template>
        <slot name="append"></slot>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CMLNode } from '../../CMLNode';
import { makePMLChildRenderer } from '../PMLNodeRenderer.ts';

const props = defineProps<{ page?: CMLNode<'Page'> }>();

const Component = computed(() => makePMLChildRenderer(props.page?.getRawNode?.()));
</script>