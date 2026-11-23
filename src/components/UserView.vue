<template>
    <div v-if="user" class="flex flex-col gap-5">
        <div class="flex flex-row gap-3">
            <div>
                <v-btn variant="tonal" icon="mdi-account" size="x-large"></v-btn>
            </div>
            <div class="flex flex-col justify-center">
                <div><span>{{ user.first }}</span> <span>{{ user.last }}</span></div>
                <div>@{{ user.username }}</div>
            </div>
        </div>
        <div class="text-lg font-bold">Authored Courses</div>
    </div>
</template>

<script setup lang="ts">
import { Server } from '@/core/api/Server.ts';
import { onMounted, ref } from 'vue';

const props = defineProps<{ uuid: string; }>();

const user = ref<NonNullable<Awaited<ReturnType<typeof Server.getUser>>> | null>(null);

onMounted(async () => {
    user.value = await Server.getUser(props.uuid) ?? null;
});
</script>