<template>
  <div class="courseRenderer relative w-full h-full" v-if="courseNode">
    <!-- HEADER -->
    <v-app-bar>
      <v-app-bar-nav-icon v-if="mobile" @click="isDrawerOpen = !isDrawerOpen"></v-app-bar-nav-icon>
      <v-app-bar-title>
        <div v-if="mobile" class="overflow-hidden text-ellipsis">{{ courseNode.attributes.name }}</div>
        <div v-else class="mx-5 flex flex-row gap-3 align-center">
          <Logo @click="triggerExit()" class="cursor-pointer"></Logo>
          <div class="opacity-50">/</div>
          <div>{{ courseNode.attributes.name }}</div>
          <template v-if="preview">
            <div class="flex-1"></div>
            <v-btn variant="flat" color="warning" @click="triggerExit()">Exit Preview</v-btn>
          </template>
        </div>
      </v-app-bar-title>
    </v-app-bar>

    <!-- NAVIGATION PANEL -->
    <v-navigation-drawer :model-value="!mobile || isDrawerOpen" :width="mobile ? '100%' : '25%'">

      <!-- operations section -->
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

      <!-- lessons and pages section -->
      <v-list>

        <!-- iterate and show all lessons -->
        <template v-for="(lessonNode, lessonIndex) in lessonNodes">
          <v-list-group>

            <!-- custom lesson name display -->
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

            <!-- iterate and show all pages in the lesson-->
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

        <!-- virtual summary page -->
        <v-list-item link v-if="maxCursor[0] === lessonNodes?.length" :active="cursor[0] === lessonNodes?.length" @click="cursor[0] = lessonNodes.length">
          <v-icon class="mr-[0.5ch]" icon="mdi-file-chart" size="x-small"></v-icon>
          <span>Summary</span>
        </v-list-item>

      </v-list>

      <!-- bottom course progress bar -->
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

    <!-- CONTENT PANEL -->
    <div ref="contentPanel" class="absolute top-0 left-0 right-0 bottom-0 overflow-auto">

      <!-- summary page-->
      <template v-if="currentIsSummaryVirtualLesson">
        <div class="w-full h-full flex flex-col justify-center items-center gap-2.5">
          <v-card color="success" variant="tonal" class="px-0.5 pt-1.5 pb-1">
            <v-card-title class="font-bold">Congratulations!</v-card-title>
            <v-card-text>
              <div class="flex flex-col gap-2.5">
                <div>
                  <template v-if="calculateCourseAccuracy === null">You have completed this text-only course.</template>
                  <template v-else>You have finished this course with a score of {{ Math.round(calculateCourseAccuracy * 100) }}%</template>
                </div>
                <v-btn variant="tonal">Leave a review</v-btn>
              </div>
            </v-card-text>
          </v-card>
        </div>
      </template>

      <!-- show if the lesson exists -->
      <template v-else-if="currentLesson">

        <!-- show if the page exists -->
        <template v-if="currentPage && currentPageList">
          <PageRenderer :class="contentPanelMarginClass" :page="currentPage">
            <template #append>
              <v-btn class="w-full" variant="tonal" :disabled="!canMoveForward" @click="moveCursorBy(1)">Next</v-btn>
            </template>
          </PageRenderer>
        </template>

        <!-- show if the page does NOT exist (parser error)-->
        <template v-else>
          <div :class="contentPanelMarginClass" class="flex flex-col gap-2.5">
            <div>Something went wrong and we were unable to render this page.</div>
            <v-btn class="w-full" variant="tonal" :disabled="!canMoveForward" @click="moveCursorBy(1)">Next</v-btn>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import Logo from '@/components/Logo.vue';
import { Server } from '@/core/api/Server.ts';
import { PMLNode } from '@/core/PMLNode.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { clamp } from '@/core/utils/clamp.ts';
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { parseCMLText } from '@/core/utils/parseCMLText.ts';
import router from '@/router/index.ts';
import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import { useDisplay } from 'vuetify';
import { CMLNode } from '../../CMLNode';
import { SerializedFrameTag } from '../PMLNodeRenderer.ts';
import { usePlayerCourseStore } from '../stores/course.ts';
import { usePlayerSessionStore } from '../stores/session.ts';
import PageRenderer from './PageRenderer.vue';

const props = withDefaults(defineProps<{ uuid?: string, xml?: string, preview?: boolean }>(), { preview: false });
const emit = defineEmits(['exit']);

const { mobile } = useDisplay();
const courseStore = usePlayerCourseStore();
const sessionStore = usePlayerSessionStore();
const popupStore = usePopupStore();

const contentPanel = ref<HTMLDivElement>();
const contentPanelMarginClass = computed(() => mobile.value ? 'ma-5' : 'ma-10');

const isDrawerOpen = ref<boolean>(false);

const courseNode = shallowRef<CMLNode<'Course'>>();
const lessonNodes = shallowRef<CMLNode<'Lesson'>[]>();
const lessonNodeToPages = shallowRef<WeakMap<CMLNode<'Lesson'>, CMLNode<'Page'>[]>>();
const pageToQuizzes = shallowRef<Map<CMLNode<'Page'>, string[]>>();

const cursor: Ref<[number, number]> = ref([0, 0]);
const maxCursor: Ref<[number, number]> = ref([0, 0]);

const currentLessonIndex = computed(() => clamp(cursor.value[0], 0, (lessonNodes.value?.length ?? 0)));
const currentPageIndex = computed(() => clamp(cursor.value[1], 0, ((lessonNodeToPages.value?.get(lessonNodes.value?.[cursor.value[0]]!)?.length ?? 1) - 1)));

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
  // if no lessons exist, interpret as 0%
  if (!lessonNodes.value?.length) return 0;

  // store reactive values for readability
  const lessons = lessonNodes.value.length;
  const lesson = currentLessonIndex.value;
  const pages = currentPageList.value?.length ?? 1;
  const page = currentPageIndex.value;

  /**
   * 
   *            ⎛  page   ⎞
   *   lesson + ⎜ ------- ⎟
   *            ⎝  pages  ⎠
   *  --------------------- = percent
   *        lessons
   * 
   */
  return (lesson + (page / pages)) / lessons;
});

const calculateCourseAccuracy = computed(() => {
  // cache quiz id to percent Record
  const storedCourseQuizData = courseStore.getData().quizPercent;

  // keep track of maximum and earned points
  let maxPoints = 0, earnedPoints = 0;

  // cache reactive values
  const lessonNodesValue = lessonNodes.value;
  const lessonNodeToPagesValue = lessonNodeToPages.value;
  const pageToQuizIdsValue = pageToQuizzes.value;

  // if lessons or pages are invalid, return a null accuracy
  if (!lessonNodesValue || !lessonNodeToPagesValue || !pageToQuizIdsValue) {
    return null;
  }

  // loop through all lessons
  for (const lessonNode of lessonNodesValue) {
    const pageNodes = lessonNodeToPagesValue.get(lessonNode);

    // ensure lesson pages are valid
    if (!pageNodes) continue;

    // loop through all pages
    for (const pageNode of pageNodes) {
      const quizIds = pageToQuizIdsValue.get(pageNode);

      // ensure page quizzes are valid
      if (!quizIds) continue;

      // loop through all quizzes
      for (const quizId of quizIds) {
        const score = storedCourseQuizData[quizId];

        // skip quizzes that don't have answers
        // may be caused by course modifications AFTER user completes it
        if (typeof score !== 'number') continue;

        // for each quiz, add the earned points from the Record
        // and increment the total possible points
        earnedPoints += score;
        maxPoints++;
      }
    }
  }

  // if no quizzes were in the course, return a null accuracy
  if (maxPoints === 0) return null;

  // otherwise return the earned over max
  return earnedPoints / maxPoints;
});

// ========================== HELPERS ==========================

/** @returns whether or not the given lesson index is beyond the maximum cursor */
function isLessonLocked(lessonIndex: number) {
  return lessonIndex > maxCursor.value[0];
}
/** @returns whether or not the given lesson index is at the maximum cursor */
function isLessonLatest(lessonIndex: number) {
  return lessonIndex === maxCursor.value[0];
}
/** @returns whether or not the given page index is beyond the maximum cursor based on the given lesson index */
function isPageLocked(lessonIndex: number, pageIndex: number) {
  return isLessonLocked(lessonIndex) || (lessonIndex === maxCursor.value[0] && pageIndex > maxCursor.value[1]);
}
/** @returns whether or not the given page index is at at the maximum cursor */
function isPageLatest(lessonIndex: number, pageIndex: number) {
  return isLessonLatest(lessonIndex) && pageIndex === maxCursor.value[1];
}

/** @returns the v-bind'ed props for the icon and its color */
function getCourseStateIndicatorIconProps(locked: boolean, latest: boolean) {
  // not yet passed
  if (locked) {
    return {
      icon: 'mdi-lock',
    }
  }

  // this is the current course
  if (latest) {
    return {
      icon: 'mdi-star-circle',
      color: 'primary'
    }
  }

  // completed or passed
  return {
    icon: 'mdi-check-circle',
    color: 'success'
  }
}

// ========================== FUNCTIONALITY ==========================

/** moves the cursor by a given delta if the operation is permitted */
function moveCursorBy(delta: number) {
  // skip zero moves
  if (delta === 0) return;

  // positive moves (forward)
  if (delta > 0) {
    // ensure move is permitted
    if (!canMoveForward.value) return;

    // if the page is the last of the lesson, move to the next lesson
    if (currentIsLastPage.value) {
      // move if the lesson is NOT the last lesson OR the summary virtual lesson
      if (!currentIsSummaryVirtualLesson.value) {
        cursor.value[0]++;
        cursor.value[1] = 0;
      }
    }
    // otherwise just move the page forward
    else {
      cursor.value[1] += delta;
    }
  }
  // negative moves (backward)
  else {
    // ensure move is permitted
    if (!canMoveBackward.value) return;

    // if the page is the first of the lesson, move to the previous lesson
    if (currentIsFirstPage.value) {
      // move if the lesson if not the first lesson
      if (!currentIsFirstLesson.value) {
        cursor.value[0]--;
        cursor.value[1] = (currentPageList?.value?.length ?? 1) - 1;
      }
    }
    // otherwise just move the page backward
    else {
      cursor.value[1] += delta;
    }
  }
}

/** saves the cursor position to the course store */
function saveCursorPosition() {
  // extract and cache reactive values
  const [currentLesson, currentPage] = cursor.value;

  // cache reactive stored data
  const data = courseStore.getData();

  // set the stored cursor to the current cursor
  data.cursor = [currentLesson, currentPage];

  // extract and cache reactive max cursor, or fallback to no unlocked items
  const [maxLesson, maxPage] = data.maxCursor ?? [0, 0];

  // only rewrite max cursor if the value is ahead of the previous value
  if (currentLesson > maxLesson || (currentLesson === maxLesson && currentPage > maxPage)) {
    // these two reactive properties should not share the same array reference
    data.maxCursor = [currentLesson, currentPage];
    maxCursor.value = [currentLesson, currentPage];
  }
}

/** performs the proper exiting behavior when requested */
function triggerExit() {
  if (props.preview) {
    // when in editing preview mode, exit should be an emitted event
    emit('exit');
  } else {
    // and in normal operations, exit should set the route to the home page
    router.push('/');
  }
}

/** sets the current cursor indicies based on requested lesson uuid and page uuid */
function setCursorById(lessonId: string, pageId?: string) {
  // locate and ensure lesson with id exists
  const foundLessonIndex = lessonNodes.value?.findIndex?.(l => l.attributes.id === lessonId) ?? -1;
  if (foundLessonIndex > -1) {
    cursor.value[0] = foundLessonIndex;

    // only if page is requested
    if (pageId) {
      // then look for the page with id
      const foundPageIndex = currentPageList.value?.findIndex?.(p => p.attributes.id === pageId) ?? -1;
      cursor.value[1] = foundPageIndex;
    } else {
      // otherwise set it to the first page
      cursor.value[1] = 0;
    }
  }
}

// ========================== WATCHERS ==========================

watch(() => [cursor.value[0], cursor.value[1]], () => {
  // store updated cursor position in memory
  saveCursorPosition();

  // ensure the content panel exists
  if (contentPanel.value) {
    // reset scroll of the course panel
    contentPanel.value.scrollTop = 0;
  }
});

watch(() => [props.uuid, props.xml], async ([uuid, xml]) => {
  // reset renderer state before attempting to parse
  // clears stale data before potential partial parsing
  courseNode.value = undefined;
  lessonNodes.value = [];
  lessonNodeToPages.value = new WeakMap();
  pageToQuizzes.value = new Map();

  // if the course uuid is given, load from server
  // otherwise, render using the given xml
  const text = uuid ? (await Server.getCourse(uuid))?.data : xml;

  // ensure that the xml string is valid
  if (!text) return;

  // trigger safe course xml parser
  const parsed = parseCMLText(text);
  const parsedResult = parsed.result;

  // errors cause the renderer to stop early
  if (!parsedResult || parsed.errors.length) {
    popupStore.alert('Unable to parse course. Check console for more details.', 'Course Parse Error');
    return console.error('unable to parse course', parsed.errors);
  }

  // parse pages to extract quizzes for progression control
  // errors are handled safely
  const quizzesMapped = encapsulateZod(() => {
    for (const pages of parsedResult.lessonNodeToPages.values()) {
      for (const page of pages) {
        // set the array reference immediately
        const quizzes: string[] = [];
        pageToQuizzes.value!.set(page, quizzes);

        // children of the page are frames
        for (const node of page.getRawNode().children) {
          // only try to extract quizzes from node frames
          if (node.tagName !== SerializedFrameTag.NodeFrame) continue;

          // quizzes are the direct children of node frames
          for (const quiz of node.children) {
            // parse and push the PMLNode quiz
            const pmlQuiz = new PMLNode('Quiz', quiz);
            quizzes.push(pmlQuiz.attributes.id);
          }
        }
      }
    }
  });
  // show errors when caching the quizzes and stop the renderer
  if (quizzesMapped.errors.length) {
    popupStore.alert('Unable to read content frames. Check console for more details.', 'Content Frame Error');
    return console.error('unable to read content frames', quizzesMapped.errors);
  }

  // finally, update the reactive variables with the parsed course data
  courseNode.value = parsedResult.courseNode;
  lessonNodes.value = parsedResult.lessonNodes;
  lessonNodeToPages.value = parsedResult.lessonNodeToPages;

  // trigger load user data for this course
  courseStore.load(courseNode.value.attributes.id);

  if (props.preview) {
    // in preview mode, let course store know about it
    courseStore.enablePreview();
  } else {
    // otherwise, the initial position of the cursor and maxCursor should be loaded from storage
    // invalid cursor positions get ironed out by the computed properties
    courseStore.disablePreview();
    const data = courseStore.getData();
    const dataCursor = data.cursor ?? [0, 0];
    const dataMaxCursor = data.maxCursor ?? [0, 0];
    cursor.value = [dataCursor[0], dataCursor[1]];
    maxCursor.value = [dataMaxCursor[0], dataMaxCursor[1]];
  }
}, { immediate: true });

// ========================== EXPOSE ==========================

defineExpose({
  setCursorById
});
</script>

<style scoped>
.courseRenderer {
  background: color-mix(in srgb, #999, rgb(var(--v-theme-background)) 95%);
}

@media (prefers-color-scheme: light) {
  .courseRenderer {
    background: #fff;
  }
}
</style>