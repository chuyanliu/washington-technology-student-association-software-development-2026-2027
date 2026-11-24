<template>
    <div>
        <v-btn @click="async () => { await userStore.loginDemo(), emit('close') }" variant="tonal">Log in to demo account</v-btn>
    </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/core/stores/user.ts';

const emit = defineEmits(['close']);

const userStore = useUserStore();
</script>