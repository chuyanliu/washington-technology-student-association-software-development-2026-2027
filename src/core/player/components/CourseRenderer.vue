<template>
  <div class="courseRenderer position-relative w-full h-full overflow-auto" v-if="courseNode && currentLesson && currentPage && currentPageList">
    <!-- MAIN LAYOUT-->
    <div class="flex flex-col h-full">
      <!-- HEADER -->
      <div class="bg-surface drop-shadow-black-10 drop-shadow-md py-7 text-xl z-1" :class="courseStore.isPreviewing ? 'bg-yellow-400' : ''">
        <div class="courseRenderer__fullWidth px-5 flex flex-row gap-5">
          <div class=flex-1>
            <div class="p-0 flex gap-0.5 text-sm opacity-75 uppercase">
              <div>{{ courseNode.attributes.name }}</div>
              <v-icon icon="mdi-chevron-right"></v-icon>
              <div>{{ currentLesson.attributes.name }}</div>
            </div>
            <div class="font-bold">{{ currentPage.attributes.name }}</div>
          </div>
          <div class=flex-1>
            <v-btn v-if="preview" icon="mdi-close" class="float-right" @click="emit('exit')"></v-btn>
            <v-btn v-else icon="mdi-close" class="float-right" @click="$router.back()"></v-btn>
          </div>
        </div>
      </div>

      <!-- CONTENT -->
      <div class="courseRenderer__main courseRenderer__fullWidth flex-1">
        <PageRenderer class="pa-10 flex-1 h-full" :page="currentPage"></PageRenderer>
      </div>
    </div>

    <!-- BOTTOM NAV -->
    <v-bottom-navigation class="courseRenderer__bottom" :class="{ mobile: mobile }">
      <v-progress-linear style="position: absolute;" :model-value="currentPageIndex" :min="0" :max="currentPageList.length - 1"></v-progress-linear>
      <v-btn class="courseRenderer__bottomButton" variant="tonal" :disabled="!canMoveBackward" @click="moveBy(-1)">
        <v-icon icon="mdi-arrow-left"></v-icon>
      </v-btn>
      <div class="courseRenderer__bottomIndex">{{ currentPageIndex + 1 }}/{{ currentPageList.length }}</div>
      <v-btn class="courseRenderer__bottomButton" variant="tonal" :disabled="!canMoveForward" @click="moveBy(1)">
        <v-icon icon="mdi-arrow-right"></v-icon>
      </v-btn>
    </v-bottom-navigation>
  </div>
  <div v-else-if="preview">
    <v-btn icon="mdi-close" @click="emit('exit')"></v-btn>
  </div>
</template>

<script setup lang="ts">
import { parseCMLText } from '@/core/utils/parseCMLText.ts';
import { computed, ref, watch, type Ref } from 'vue';
import { useDisplay } from 'vuetify';
import { CMLNode } from '../../CMLNode';
import { usePlayerCourseStore } from '../stores/course.ts';
import { usePlayerSessionStore } from '../stores/session.ts';
import PageRenderer from './PageRenderer.vue';
import { Server } from '@/core/api/Server.ts';

const props = withDefaults(defineProps<{ uuid?: string, xml?: string, preview?: boolean }>(), { preview: false });
const emit = defineEmits(['exit']);

const { mobile } = useDisplay();
const courseStore = usePlayerCourseStore();
const sessionStore = usePlayerSessionStore();

const courseNode = ref<CMLNode<'Course'>>();
const lessonNodes = ref<CMLNode<'Lesson'>[]>();
const lessonNodeToPages = ref<WeakMap<CMLNode<'Lesson'>, CMLNode<'Page'>[]>>();

const cursor: Ref<[number, number]> = ref([0, 0]);

const currentLessonIndex = computed(() => cursor.value[0]);
const currentPageIndex = computed(() => cursor.value[1]);

const currentLesson = computed<CMLNode<'Lesson'> | null>(() => lessonNodes.value?.[currentLessonIndex.value] ?? null);
const currentPageList = computed<CMLNode<'Page'>[] | null>(() => lessonNodeToPages.value?.get?.(currentLesson.value!) ?? null);
const currentPage = computed<CMLNode<'Page'> | null>(() => currentPageList.value?.[currentPageIndex.value] ?? null);

const currentIsFirstLesson = computed(() => currentLessonIndex.value === 0);
const currentIsFirstPage = computed(() => currentPageIndex.value === 0);
const currentIsLastLesson = computed(() => currentLessonIndex.value + 1 === lessonNodes.value!.length);
const currentIsLastPage = computed(() => currentPageIndex.value + 1 === currentPageList.value?.length);

const preventContinueByQuiz = computed(() => sessionStore.activeQuizzes.size > 0);

const canMoveBackward = computed(() => !currentIsFirstPage.value || !currentIsFirstLesson.value);
const canMoveForward = computed(() => (!currentIsLastPage.value || !currentIsLastLesson.value) && !preventContinueByQuiz.value);

function moveBy(delta: number) {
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
        cursor.value[1] = (currentPageList?.value?.length ?? 1) - 1;
      }
    } else {
      cursor.value[1] += delta;
    }
  }
  saveCursorPosition();
}

function saveCursorPosition() {
  if (!currentLesson.value || !currentPage.value) return;
  courseStore.getData().cursor = { lesson: currentLesson.value.attributes.id, page: currentPage.value.attributes?.id };
}

function setCursorById(lessonId: string, pageId?: string) {
  const foundLessonIndex = lessonNodes.value?.findIndex?.(l => l.attributes.id === lessonId) ?? -1;
  if (foundLessonIndex > -1) {
    cursor.value[0] = foundLessonIndex;

    if (pageId) {
      const foundPageIndex = currentPageList.value?.findIndex?.(p => p.attributes.id === pageId) ?? -1;
      cursor.value[1] = foundPageIndex;
    }
  }
}

watch(() => [props.uuid, props.xml], async ([uuid, xml]) => {
  courseNode.value = undefined;
  lessonNodes.value = [];
  lessonNodeToPages.value = new WeakMap();

  const text = uuid ? (await Server.getCourse(uuid))?.data : xml;
  if (!text) return;

  const parsed = parseCMLText(text);

  const parsedResult = parsed.result;
  if (!parsedResult || parsed.errors.length) return console.error('unable to parse lesson', parsed.errors);

  courseNode.value = parsedResult.courseNode;
  lessonNodes.value = parsedResult.lessonNodes;
  lessonNodeToPages.value = parsedResult.lessonNodeToPages;

  courseStore.load(courseNode.value.attributes.id);

  if (props.preview) {
    courseStore.enablePreview();
  } else {
    courseStore.disablePreview();
    const data = courseStore.getData();
    if (data.cursor) {
      setCursorById(data.cursor.lesson, data.cursor.page);
    }
  }
}, { immediate: true });

defineExpose({
  setCursorById
});
</script>

<style scoped>
.courseRenderer__fullWidth {
  width: 100vw;
  max-width: 75vh;
  margin-left: auto;
  margin-right: auto;
}

.courseRenderer {
  background: color-mix(in srgb, #000000, rgb(var(--v-theme-background)) 95%);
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