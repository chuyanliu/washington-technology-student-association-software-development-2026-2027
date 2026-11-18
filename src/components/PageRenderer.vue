<template>
    <div>{{ page.attributes.name }}</div>
    <div class="pageRenderer__wrapper">
        <component :is="Component"></component>
    </div>
</template>

<script setup lang="ts">
import type { CMLNode } from '@/core/CMLNode';
import { makePMLChildRenderer } from '@/core/PMLNode';
const props = defineProps<{ page: CMLNode<'Page'> }>();

const Component = makePMLChildRenderer(props.page);
</script>