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
        <div v-if="userCourses">
            <div class="text-lg font-bold">Authored Courses</div>
            <div class="max-h-[50vh] overflow-auto bg-[color-mix(in_srgb,rgb(var(--v-color-background),rgb(var(--v-color-surface))] rounded-lg">
                <CourseListView vertical :courses="userCourses" @click="emit('close')"></CourseListView>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Server } from '@/core/api/Server.ts';
import { onMounted, ref } from 'vue';
import CourseListView from './CourseListView.vue';

const props = defineProps<{ uuid: string; }>();

const emit = defineEmits(['close']);

const user = ref<NonNullable<Awaited<ReturnType<typeof Server.getUser>>> | null>(null);
const userCourses = ref<NonNullable<Awaited<ReturnType<typeof Server.getCourses>>> | null>(null);

onMounted(async () => {
    user.value = await Server.getUser(props.uuid) ?? null;
    userCourses.value = await Server.getUserCourses(props.uuid) ?? null;
});
</script>