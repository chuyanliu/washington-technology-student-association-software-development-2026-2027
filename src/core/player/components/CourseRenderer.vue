<template>
  <div class="courseRenderer relative w-full h-full" v-if="courseNode">
    <!-- HEADER -->
    <v-app-bar>
      <v-app-bar-nav-icon v-if="mobile" @click="isDrawerOpen = !isDrawerOpen"></v-app-bar-nav-icon>
      <v-app-bar-title>
        <div v-if="mobile" class="overflow-hidden text-ellipsis">{{ courseNode.attributes.name }}</div>
        <div v-else class="mx-5 flex flex-row gap-3 align-center">
          <div>CURIO APP</div>
          <div class="opacity-50">/</div>
          <div>{{ courseNode.attributes.name }}</div>
          <template v-if="preview">
            <div class="flex-1"></div>
            <v-btn variant="flat" color="warning" @click="triggerExit()">Exit Preview</v-btn>
          </template>
        </div>
      </v-app-bar-title>
    </v-app-bar>

    <!-- LEFT PANEL: NAV -->
    <v-navigation-drawer :model-value="!mobile || isDrawerOpen" :width="mobile ? '100%' : '25%'">
      <v-list>
        <template v-if="preview">
          <v-list-item link prepend-icon="mdi-chevron-left" title="Back to Editor" prepend-gap="1em" @click="triggerExit()"></v-list-item>
          <v-list-item>
            <v-card color="warning" variant="tonal" class="mx-0.5 my-1.5">
              <v-card-title class="font-bold">Preview Mode</v-card-title>
              <v-card-text>In preview mode, the course cursor and quiz responses will not be saved. To exit preview mode, click the button in the top right or the button just above this card.</v-card-text>
            </v-card>
          </v-list-item>
        </template>
        <v-list-item v-else link prepend-icon="mdi-home" title="Home" prepend-gap="1em" @click="triggerExit()"></v-list-item>
      </v-list>
      <v-divider></v-divider>
      <v-list>
        <template v-for="(lessonNode, lessonIndex) in lessonNodes">
          <v-list-group>
            <template v-slot:activator="{ props }">
              <v-list-item v-bind="props" density="compact" :disabled="isLessonLocked(lessonIndex)">
                <template #title>
                  <div class="text-wrap font-bold text-md">
                    <v-icon class="mr-[0.5ch]" v-bind="getCourseStateIndicatorIconProps(isLessonLocked(lessonIndex), isLessonLatest(lessonIndex))" size="x-small"></v-icon>
                    <span>{{ lessonNode.attributes.name }}</span>
                  </div>
                </template>
              </v-list-item>
            </template>
            <v-list-item link
              density="compact"
              class="pl-[3em]"
              v-for="(page, pageIndex) in (lessonNodeToPages?.get(lessonNode) ?? [])"
              :disabled="isPageLocked(lessonIndex, pageIndex)"
              :active="cursor[0] === lessonIndex && cursor[1] === pageIndex"
              @click="cursor = [lessonIndex, pageIndex]">
              <v-icon class="mr-[0.5ch]" v-bind="getCourseStateIndicatorIconProps(isPageLocked(lessonIndex, pageIndex), isPageLatest(lessonIndex, pageIndex))" size="x-small"></v-icon>
              <span>{{ page.attributes.name }}</span>
            </v-list-item>
          </v-list-group>
        </template>
        <v-list-item link v-if="maxCursor[0] === lessonNodes?.length" :active="cursor[0] === lessonNodes?.length" @click="cursor[0] = lessonNodes.length">
          <v-icon class="mr-[0.5ch]" icon="mdi-file-chart" size="x-small"></v-icon>
          <span>Summary</span>
        </v-list-item>
      </v-list>

      <template #append>
        <v-list-item class="pa-0">
          <div class="pa-4 flex flex-col gap-4">
            <div class="text-lg" v-if="mobile">Course Progress</div>
            <div class="flex flex-row gap-4 align-center">
              <v-progress-linear :model-value="displayProgressValue" :max="1"></v-progress-linear>
              <div>{{ Math.round(displayProgressValue * 100) }}%</div>
            </div>
          </div>
        </v-list-item>
      </template>
    </v-navigation-drawer>

    <!-- RIGHT PANEL: CONTENT -->
    <div ref="contentPanel" class="absolute top-0 left-0 right-0 bottom-0 overflow-auto">
      <!-- summary page-->
      <template v-if="currentIsSummaryVirtualLesson">
        <div class="w-full h-full flex flex-col justify-center items-center gap-2.5">
          <!-- <div class="font-bold text-3xl">Summary</div> -->
          <v-card color="success" variant="tonal" class="px-0.5 pt-1.5 pb-1">
            <v-card-title class="font-bold">Congratulations!</v-card-title>
            <v-card-text>
              <template v-if="calculateCourseAccuracy === null">You have completed this text-only course.</template>
              <template v-else>You have finished this course with a score of {{ Math.round(calculateCourseAccuracy * 100) }}%</template>
            </v-card-text>
          </v-card>
        </div>
      </template>
      <template v-else-if="currentLesson">
        <!-- show if the page exists -->
        <template v-if="currentPage && currentPageList">
          <PageRenderer :class="getContentRendererMarginClass()" :page="currentPage">
            <template #append>
              <v-btn class="w-full" variant="tonal" :disabled="!canMoveForward" @click="moveBy(1)">Next</v-btn>
            </template>
          </PageRenderer>
        </template>
        <!-- show if the page does NOT exist-->
        <template v-else>
          <div :class="getContentRendererMarginClass()" class="flex flex-col gap-2.5">
            <div>Something went wrong and we were unable to render this page.</div>
            <v-btn class="w-full" variant="tonal" :disabled="!canMoveForward" @click="moveBy(1)">Next</v-btn>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { parseCMLText } from '@/core/utils/parseCMLText.ts';
import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import { useDisplay } from 'vuetify';
import { CMLNode } from '../../CMLNode';
import { usePlayerCourseStore } from '../stores/course.ts';
import { usePlayerSessionStore } from '../stores/session.ts';
import PageRenderer from './PageRenderer.vue';
import { Server } from '@/core/api/Server.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { SerializedFrameTag } from '../PMLNodeRenderer.ts';
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { PMLNode } from '@/core/PMLNode.ts';
import router from '@/router/index.ts';
import { clamp } from '@/core/utils/clamp.ts';

const props = withDefaults(defineProps<{ uuid?: string, xml?: string, preview?: boolean }>(), { preview: false });
const emit = defineEmits(['exit']);

const { mobile } = useDisplay();
const courseStore = usePlayerCourseStore();
const sessionStore = usePlayerSessionStore();
const popupStore = usePopupStore();

const contentPanel = ref<HTMLDivElement>();

const isDrawerOpen = ref<boolean>(false);

const courseNode = shallowRef<CMLNode<'Course'>>();
const lessonNodes = shallowRef<CMLNode<'Lesson'>[]>();
const lessonNodeToPages = shallowRef<WeakMap<CMLNode<'Lesson'>, CMLNode<'Page'>[]>>();
const pageToQuizzes = shallowRef<Map<CMLNode<'Page'>, string[]>>();

const cursor: Ref<[number, number]> = ref([0, 0]);
const maxCursor: Ref<[number, number]> = ref([0, 0]);

watch(() => [cursor.value[0], cursor.value[1]], () => {
  saveCursorPosition();

  // reset scroll of the course panel
  if (contentPanel.value) {
    contentPanel.value.scrollTop = 0;
  }
});

function isLessonLocked(lessonIndex: number) {
  return lessonIndex > maxCursor.value[0];
}
function isLessonLatest(lessonIndex: number) {
  return lessonIndex === maxCursor.value[0];
}
function isPageLocked(lessonIndex: number, pageIndex: number) {
  return isLessonLocked(lessonIndex) || (lessonIndex === maxCursor.value[0] && pageIndex > maxCursor.value[1]);
}
function isPageLatest(lessonIndex: number, pageIndex: number) {
  return isLessonLatest(lessonIndex) && pageIndex === maxCursor.value[1];
}

function getContentRendererMarginClass() {
  return mobile.value ? 'ma-5' : 'ma-10';
}

function getCourseStateIndicatorIconProps(locked: boolean, latest: boolean) {
  return {
    icon: locked ? 'mdi-lock' : latest ? 'mdi-pin' : 'mdi-check-circle',
    color: locked ? '' : latest ? 'primary' : 'success'
  }
}

const currentLessonIndex = computed(() => clamp(cursor.value[0], 0, (lessonNodes.value?.length ?? 0) + 1));
const currentPageIndex = computed(() => clamp(cursor.value[1], 0, (lessonNodeToPages.value?.get(lessonNodes.value?.[cursor.value[0]]!)?.length ?? 0)));

const currentLesson = computed<CMLNode<'Lesson'> | null>(() => lessonNodes.value?.[currentLessonIndex.value] ?? null);
const currentPageList = computed<CMLNode<'Page'>[] | null>(() => lessonNodeToPages.value?.get?.(currentLesson.value!) ?? null);
const currentPage = computed<CMLNode<'Page'> | null>(() => currentPageList.value?.[currentPageIndex.value] ?? null);

const currentIsFirstLesson = computed(() => currentLessonIndex.value === 0);
const currentIsFirstPage = computed(() => currentPageIndex.value === 0);
const currentIsLastLesson = computed(() => currentLessonIndex.value + 1 === lessonNodes.value!.length);
const currentIsSummaryVirtualLesson = computed(() => currentLessonIndex.value === lessonNodes.value!.length);
const currentIsLastPage = computed(() => currentPageIndex.value + 1 === currentPageList.value?.length);

const preventContinueByQuiz = computed(() => sessionStore.activeQuizzes.size > 0);

const canMoveBackward = computed(() => !currentIsFirstPage.value || !currentIsFirstLesson.value);
const canMoveForward = computed(() => (!currentIsLastPage.value || !currentIsLastLesson.value || !currentIsSummaryVirtualLesson.value) && !preventContinueByQuiz.value);

const displayProgressValue = computed(() => {
  if (!lessonNodes.value?.length) return 0;

  const lessons = lessonNodes.value.length;
  const lesson = currentLessonIndex.value;
  const pages = currentPageList.value?.length ?? 1;
  const page = currentPageIndex.value;

  return (lesson + page / pages) / lessons;
});

const calculateCourseAccuracy = computed(() => {
  console.warn('calculate course accuracy called');
  const storedCourseQuizData = courseStore.getData().quizPercent;
  let maxPoints = 0, earnedPoints = 0;

  const lessonNodesValue = lessonNodes.value;
  const lessonNodeToPagesValue = lessonNodeToPages.value;
  const pageToQuizIdsValue = pageToQuizzes.value;
  if (!lessonNodesValue || !lessonNodeToPagesValue || !pageToQuizIdsValue) {
    return null;
  }

  for (const lessonNode of lessonNodesValue) {
    const pageNodes = lessonNodeToPagesValue.get(lessonNode);
    if (!pageNodes) continue;

    for (const pageNode of pageNodes) {
      const quizIds = pageToQuizIdsValue.get(pageNode);
      if (!quizIds) continue;


      for (const quizId of quizIds) {
        earnedPoints += storedCourseQuizData[quizId];
        maxPoints++;
      }
    }
  }

  if (maxPoints === 0) return null;

  return earnedPoints / maxPoints;
});

function triggerExit() {
  if (props.preview) {
    emit('exit');
  } else {
    router.push('/');
  }
}

function moveBy(delta: number) {
  if (delta === 0) return;

  if (delta > 0) {
    if (!canMoveForward.value) return;
    if (currentIsLastPage.value) {
      if (!currentIsSummaryVirtualLesson.value) {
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
}

function saveCursorPosition() {
  const [currentLesson, currentPage] = cursor.value;

  const data = courseStore.getData();
  data.cursor = [currentLesson, currentPage];

  // only rewrite max cursor if the value is ahead of the previous value
  const [maxLesson, maxPage] = data.maxCursor ?? [0, 0];
  if (currentLesson > maxLesson || (currentLesson === maxLesson && currentPage > maxPage)) {
    data.maxCursor = [currentLesson, currentPage];
    maxCursor.value = [currentLesson, currentPage];
  }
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
  pageToQuizzes.value = new Map();

  const text = uuid ? (await Server.getCourse(uuid))?.data : xml;
  if (!text) return;

  const parsed = parseCMLText(text);

  const parsedResult = parsed.result;
  if (!parsedResult || parsed.errors.length) {
    popupStore.alert('Unable to parse course. Check console for more details.', 'Course Parse Error');
    return console.error('unable to parse course', parsed.errors);
  }

  const quizzesMapped = encapsulateZod(() => {
    for (const pages of parsedResult.lessonNodeToPages.values()) {
      for (const page of pages) {
        for (const node of page.getRawNode().children) {
          if (node.tagName !== SerializedFrameTag.NodeFrame) continue;
          const quizzes: string[] = [];
          pageToQuizzes.value!.set(page, quizzes);

          for (const quiz of node.children) {
            const pmlQuiz = new PMLNode('Quiz', quiz);
            quizzes.push(pmlQuiz.attributes.id);
          }
        }
      }
    }
  });
  if (quizzesMapped.errors.length) {
    popupStore.alert('Unable to read content frames. Check console for more details.', 'Content Frame Error');
    return console.error('unable to read content frames', quizzesMapped.errors);
  }

  courseNode.value = parsedResult.courseNode;
  lessonNodes.value = parsedResult.lessonNodes;
  lessonNodeToPages.value = parsedResult.lessonNodeToPages;

  courseStore.load(courseNode.value.attributes.id);

  if (props.preview) {
    courseStore.enablePreview();
  } else {
    courseStore.disablePreview();
    const data = courseStore.getData();
    const dataCursor = data.cursor ?? [0, 0];
    const dataMaxCursor = data.maxCursor ?? [0, 0];
    cursor.value = [dataCursor[0], dataCursor[1]];
    maxCursor.value = [dataMaxCursor[0], dataMaxCursor[1]];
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
  background: color-mix(in srgb, #999, rgb(var(--v-theme-background)) 95%);
}

@media (prefers-color-scheme: light) {
  .courseRenderer {
    background: #fff;
  }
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