<template>
</template>

<script setup lang="ts">
import type { PMLAttributeShapes } from '@/core/PMLNodes.ts';
import z from 'zod';

const props = defineProps<{
    attributes: z.infer<typeof PMLAttributeShapes.Question>
}>();
</script>