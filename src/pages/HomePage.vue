<template>
    <CommonToolbar>
        <div class="p-5 grid grid-flow-col gap-5">
            <v-card v-for="course in homePageCourses" class="flex flex-col">
                <v-card-title>{{ course.title }}</v-card-title>
                <v-card-subtitle>by {{ course.authorName }}</v-card-subtitle>
                <v-card-text class="flex-1">{{ course.description }}</v-card-text>
                <v-card-actions>
                    <div class="flex-1"></div>
                    <v-btn variant="tonal">Play</v-btn>
                </v-card-actions>
            </v-card>
        </div>
    </CommonToolbar>
</template>

<script setup lang="ts">
import CommonToolbar from '@/components/CommonToolbar.vue';
import { Server } from '@/core/api/Server';
import { onMounted, ref } from 'vue';


const homePageCourses = ref<NonNullable<Awaited<ReturnType<typeof Server.getCourses>>> | null>();

onMounted(async () => {
    homePageCourses.value = await Server.getCourses();
})
</script>