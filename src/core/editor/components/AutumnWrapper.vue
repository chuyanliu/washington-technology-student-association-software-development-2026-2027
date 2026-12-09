<template>
    <AutumnNoteEditor v-model="model" :options="variant === 'min' ? autumnNoteMinOptions : autumnNoteOptions"></AutumnNoteEditor>
</template>

<script setup lang="ts">
import AutumnNoteEditor from 'autumnnote-vue';
import 'autumnnote/dist/autumnnote.css';
import { autumnNoteMinOptions, autumnNoteOptions } from '../AutumnNoteConfig.ts';

// wraps AutumnNote with preconfigured options selected from a string
const props = withDefaults(defineProps<{ variant?: 'normal' | 'min' }>(), { variant: 'normal' });
const model = defineModel<string>();
</script>