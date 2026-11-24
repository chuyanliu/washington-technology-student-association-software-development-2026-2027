<template>
    <div>
        <v-btn @click="async () => { await userStore.login('e5499d60-a8f5-4e26-aea8-2f3e369a0a5b'), emit('close') }" variant="tonal">Log in to demo account</v-btn>
    </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/core/stores/user.ts';

const emit = defineEmits(['close']);

const userStore = useUserStore();
</script>