<template>
    <AutumnNoteEditor v-model="model" :options="variant === 'min' ? autumnNoteMinOptions : autumnNoteOptions"></AutumnNoteEditor>
</template>

<script setup lang="ts">
import 'autumnnote/dist/autumnnote.css';
import AutumnNoteEditor from 'autumnnote-vue';
import { autumnNoteMinOptions, autumnNoteOptions } from '../AutumnNoteConfig.ts';

const props = withDefaults(defineProps<{
    variant?: 'normal' | 'min'
}>(), {
    variant: 'normal'
});
const model = defineModel<string>();
</script>