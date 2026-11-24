<template>
    <div class="p-5 gap-5" :class="vertical ? 'flex flex-col' : 'grid grid-flow-col'">
        <v-card v-if="courses && courses.length > 0" v-for="course in courses" class="flex flex-col">
            <v-card-title>{{ course.title }}</v-card-title>
            <v-card-subtitle>by {{ course.authorName }}</v-card-subtitle>
            <v-card-text class="flex-1">{{ course.description }}</v-card-text>
            <v-card-actions>
                <div class="flex-1"></div>
                <v-btn variant="tonal" @click="$router.push(`/player/${course.uuid}`), emit('click')">Play</v-btn>
                <v-btn variant="flat" @click="$router.push(`/editor/${course.uuid}`), emit('click')" v-if="course.authorUuid === userStore.user?.uuid" color="primary">Edit</v-btn>
            </v-card-actions>
        </v-card>
        <div v-else>Unable to load courses</div>
    </div>
</template>

<script setup lang="ts">
import type { Server } from '@/core/api/Server.ts';
import { useUserStore } from '@/core/stores/user.ts';

const props = withDefaults(defineProps<{
    vertical?: boolean,
    courses: NonNullable<Awaited<ReturnType<typeof Server.getCourses>>> | null
}>(), { vertical: false });

const emit = defineEmits(['click']);

const userStore = useUserStore();
</script>