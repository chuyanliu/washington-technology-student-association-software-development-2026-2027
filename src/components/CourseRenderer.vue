<template>
  <template v-if="course">
    <h1>{{ course.attributes.name }}</h1>
    <PageRenderer :page="currentPage"></PageRenderer>
  </template>
</template>

<script setup lang="ts">
import { CMLNode } from '@/core/CMLNode.ts';
import { computed, ref, watch, type Ref } from 'vue';
import PageRenderer from './PageRenderer.vue';
import { encapsulateZod, UGCError } from '@/core/utils/encapsulateZod.ts';

const props = defineProps<{ xml: string }>();

const course = ref<CMLNode<'Course'>>();
const lessons = ref<CMLNode<'Lesson'>[]>();
const pages = ref<WeakMap<CMLNode<'Lesson'>, CMLNode<'Page'>[]>>();

const cursor: Ref<[number, number]> = ref([0, 0]);

const currentLesson = computed<CMLNode<'Lesson'>>(() => lessons.value![cursor.value[0]]);
const currentPage = computed<CMLNode<'Page'>>(() => pages.value!.get(currentLesson.value)![cursor.value[1]]);

const parser = new DOMParser();
watch(() => props.xml, (text) => {
  course.value = undefined;
  lessons.value = [];
  pages.value = new WeakMap();

  encapsulateZod(() => {
    const doc = parser.parseFromString(text, 'text/xml');
    if (doc.getElementsByTagName('script').length > 0) {
      return console.warn('not allowed');
    }

    if (doc.getElementsByName('parsererror').length > 0) throw new UGCError('XML parser error');
    if (doc.documentElement.tagName !== 'Course') throw new UGCError('Document root must be <Course> node');

    course.value = new CMLNode('Course', doc.documentElement);
    for (const lesson of doc.documentElement.children) {
      const l = new CMLNode('Lesson', lesson);
      lessons.value!.push(l);

      const pa: CMLNode<'Page'>[] = [];
      pages.value!.set(l, pa);
      for (const page of lesson.children) {
        pa.push(new CMLNode('Page', page));
      }
    }
  });
}, { immediate: true });
</script>