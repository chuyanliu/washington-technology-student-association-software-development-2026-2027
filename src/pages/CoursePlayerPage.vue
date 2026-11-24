<template>
  <CourseRenderer ref="courseRenderer" :uuid="courseId"></CourseRenderer>
</template>

<script lang="ts" setup>
import CourseRenderer from '@/core/player/components/CourseRenderer.vue';

const props = defineProps<{ courseId: string }>();
</script>
