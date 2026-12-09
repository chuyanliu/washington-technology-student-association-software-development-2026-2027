<template>
    <CommonToolbar>
        <CourseListView :courses="homePageCourses"></CourseListView>
        <!-- <v-btn variant="flat" color="red" @click="localStorage.clear()">CLEAR LOCAL STORAGE DATA</v-btn> -->
    </CommonToolbar>
</template>

<script setup lang="ts">
import CommonToolbar from '@/components/CommonToolbar.vue';
import CourseListView from '@/components/CourseListView.vue';
import { Server } from '@/core/api/Server';
import { onMounted, ref } from 'vue';

// const localStorage = window.localStorage;

const homePageCourses = ref<NonNullable<Awaited<ReturnType<typeof Server.getCourses>>> | null>(null);

onMounted(async () => {
    homePageCourses.value = await Server.getCourses();
});
</script>