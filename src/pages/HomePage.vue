<template>
    <CommonToolbar>
        <CourseListView :courses="homePageCourses"></CourseListView>
    </CommonToolbar>
</template>

<script setup lang="ts">
import CommonToolbar from '@/components/CommonToolbar.vue';
import CourseListView from '@/components/CourseListView.vue';
import { Server } from '@/core/api/Server';
import { onMounted, ref } from 'vue';


const homePageCourses = ref<NonNullable<Awaited<ReturnType<typeof Server.getCourses>>> | null>(null);

onMounted(async () => {
    homePageCourses.value = await Server.getCourses();
})
</script>