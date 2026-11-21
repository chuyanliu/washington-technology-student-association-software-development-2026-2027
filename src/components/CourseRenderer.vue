<template>
  <div class="courseRenderer" v-if="courseNode">
    <!-- MAIN LAYOUT-->
    <div class="flex flex-col h-full">
      <!-- HEADER -->
      <div class="bg-surface drop-shadow-black-20 drop-shadow-2xl py-7 text-xl">
        <div class="courseRenderer__fullWidth px-5">
          <div class="p-0 flex gap-0.5 text-sm opacity-75 uppercase">
            <div>{{ courseNode.attributes.name }}</div>
            <v-icon icon="mdi-chevron-right"></v-icon>
            <div>{{ currentLesson.attributes.name }}</div>
          </div>
          <div class="font-bold">{{ currentPage.attributes.name }}</div>
        </div>
      </div>

      <!-- CONTENT -->
      <div class="courseRenderer__main courseRenderer__fullWidth flex-1">
        <PageRenderer class="pa-10 flex-1" :page="currentPage"></PageRenderer>
      </div>
    </div>

    <!-- BOTTOM NAV -->
    <v-bottom-navigation class="courseRenderer__bottom" :class="{ mobile: mobile }">
      <v-progress-linear style="position: absolute;" :model-value="currentPageIndex" :min="0" :max="currentPageList.length - 1"></v-progress-linear>
      <v-btn class="courseRenderer__bottomButton" variant="tonal" :disabled="!canMoveBackward" @click="move(-1)">
        <v-icon icon="mdi-arrow-left"></v-icon>
      </v-btn>
      <div class="courseRenderer__bottomIndex">{{ currentPageIndex + 1 }}/{{ currentPageList.length }}</div>
      <v-btn class="courseRenderer__bottomButton" variant="tonal" :disabled="!canMoveForward" @click="move(1)">
        <v-icon icon="mdi-arrow-right"></v-icon>
      </v-btn>
    </v-bottom-navigation>
  </div>
</template>

<script setup lang="ts">
import { CMLNode } from '@/core/CMLNode.ts';
import { computed, ref, watch, type Ref } from 'vue';
import PageRenderer from './PageRenderer.vue';
import { encapsulateZod, UGCError } from '@/core/utils/encapsulateZod.ts';
import { usePageStore } from '@/stores/page.ts';
import { useDisplay } from 'vuetify';

const props = defineProps<{ xml: string }>();

const { mobile } = useDisplay();
const pageStore = usePageStore();

const courseNode = ref<CMLNode<'Course'>>();
const lessonNodes = ref<CMLNode<'Lesson'>[]>();
const lessonNodeToPages = ref<WeakMap<CMLNode<'Lesson'>, CMLNode<'Page'>[]>>();

const cursor: Ref<[number, number]> = ref([0, 0]);

const currentLessonIndex = computed(() => cursor.value[0]);
const currentPageIndex = computed(() => cursor.value[1]);

const currentLesson = computed<CMLNode<'Lesson'>>(() => lessonNodes.value![currentLessonIndex.value]);
const currentPageList = computed<CMLNode<'Page'>[]>(() => lessonNodeToPages.value!.get(currentLesson.value)!);
const currentPage = computed<CMLNode<'Page'>>(() => currentPageList.value[currentPageIndex.value]);

const currentIsFirstLesson = computed(() => currentLessonIndex.value === 0);
const currentIsFirstPage = computed(() => currentPageIndex.value === 0);
const currentIsLastLesson = computed(() => currentLessonIndex.value + 1 === lessonNodes.value!.length);
const currentIsLastPage = computed(() => currentPageIndex.value + 1 === currentPageList.value.length);

const preventContinueByQuiz = computed(() => currentPage.value.attributes.type === 'quiz' ? !pageStore.state.questionsSubmitted : false);

const canMoveBackward = computed(() => !currentIsFirstPage.value || !currentIsFirstLesson.value);
const canMoveForward = computed(() => (!currentIsLastPage.value || !currentIsLastLesson.value) && !preventContinueByQuiz.value);

function move(delta: number) {
  if (delta === 0) return;
  if (delta > 0) {
    if (!canMoveForward.value) return;
    if (currentIsLastPage.value) {
      if (!currentIsLastLesson.value) {
        cursor.value[0]++;
        cursor.value[1] = 0;
      }
    } else {
      cursor.value[1] += delta;
    }
  } else {
    if (!canMoveBackward.value) return;
    if (currentIsFirstPage.value) {
      if (!currentIsFirstLesson.value) {
        cursor.value[0]--;
        cursor.value[1] = (currentPageList.value.length ?? 1) - 1;
      }
    } else {
      cursor.value[1] += delta;
    }
  }
}

const parser = new DOMParser();
watch(() => props.xml, (text) => {
  courseNode.value = undefined;
  lessonNodes.value = [];
  lessonNodeToPages.value = new WeakMap();

  encapsulateZod(() => {
    const doc = parser.parseFromString(text, 'text/xml');
    if (doc.getElementsByTagName('script').length > 0) {
      return console.warn('not allowed');
    }

    if (doc.getElementsByName('parsererror').length > 0) throw new UGCError('XML parser error');
    if (doc.documentElement.tagName !== 'Course') throw new UGCError('Document root must be <Course> node');

    courseNode.value = new CMLNode('Course', doc.documentElement);
    for (const lesson of doc.documentElement.children) {
      const l = new CMLNode('Lesson', lesson);
      lessonNodes.value!.push(l);

      const pa: CMLNode<'Page'>[] = [];
      lessonNodeToPages.value!.set(l, pa);
      for (const page of lesson.children) {
        pa.push(new CMLNode('Page', page));
      }
    }
  });
}, { immediate: true });
</script>

<style>
.courseRenderer__fullWidth {
  width: 100vw;
  max-width: 75vh;
  margin-left: auto;
  margin-right: auto;
}

.courseRenderer {
  position: relative;
  width: 100%;
  height: 100%;
}

.courseRenderer__main {
  position: relative;
  background: color-mix(in srgb, rgb(var(--v-theme-surface)), rgb(var(--v-theme-background)) 50%);
  box-shadow: 0 0 5em color-mix(in srgb(rgb(var(--v-shadow-color)), transparent 50%));
}

.courseRenderer__bottomIndex {
  font-size: 1.5em;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 2em;
}

.courseRenderer__bottom.mobile .courseRenderer__bottomButton,
.courseRenderer__bottom.mobile .courseRenderer__bottomIndex {
  flex: 1;
  max-width: none;
}
</style>