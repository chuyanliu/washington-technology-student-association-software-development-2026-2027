<template>
  <template v-if="currentPreviewingXML">
    <CourseRenderer ref="currentPreviewingCourseRenderer" :xml="currentPreviewingXML" :preview="true" @exit="currentPreviewingXML = null"></CourseRenderer>
  </template>
  <template v-else-if="currentCourse">
    <v-app-bar>
      <v-app-bar-nav-icon icon="mdi-chevron-left" @click="$router.back()"></v-app-bar-nav-icon>
      <v-app-bar-title>
        <span>Editing: {{ currentCourse.name ?? 'Untitled' }}</span>
        <div class="flex flex-row gap-3 float-right pr-4">
          <v-btn @click="__DEVELOPMENT_ONLY_downloadXML()" color="red" variant="flat">Download Course XML (**ONLY FOR DEVELOPMENT VERSION** YOU GUYS NEED TO USE THIS BUTTON OFTEN TO SAVE YOUR PROGRESS!)</v-btn>
          <v-btn @click="actionPreview()" color="success" variant="flat">Preview</v-btn>
        </div>
      </v-app-bar-title>
    </v-app-bar>

    <PanelGroup :direction="mobile ? 'vertical' : 'horizontal'" class="content-size">
      <Panel :defaultSize="33" :minSize="0">
        <div class="flex flex-col gap-5 p-5">
          <!-- EDITING COURSE CARD -->
          <v-card class="px-2 py-3">
            <v-card-title>Course Details</v-card-title>
            <v-card-text class="flex flex-col gap-2.5">
              <v-text-field label="Course Name" v-model="currentCourse.name"></v-text-field>
              <v-text-field label="Course Description" v-model="currentCourse.description"></v-text-field>
            </v-card-text>
          </v-card>
          <div class="flex flex-wrap flex-row gap-2.5">
            <v-btn v-if="currentCourse.lessons.length === 0" variant="tonal">No lessons yet.</v-btn>
            <VueDraggable v-else v-model="currentCourse.lessons" class="flex flex-wrap flex-row gap-2.5">
              <v-btn v-for="lesson in currentCourse.lessons" :variant="editingLesson === lesson ? 'flat' : 'tonal'" color="primary" @click="editingLesson = lesson, editingPage = lesson.pages[0] ?? undefined">{{ lesson.name }}</v-btn>
            </VueDraggable>
            <v-btn variant="tonal" color="success" @click="currentCourse.newLesson()">Add Lesson</v-btn>
          </div>

          <!-- EDITING LESSON CARD -->
          <v-card class="px-2 py-3" v-if="editingLesson">
            <v-card-title>
              <span>Lesson Details</span>
              <v-btn v-if="editingLesson"
                variant="flat"
                density="comfortable"
                color="red"
                class="float-right"
                @click="currentCourse.deleteLesson(editingLesson) && (editingLesson = undefined, editingPage = undefined)">Delete Lesson "{{ editingLesson.name }}"</v-btn>
            </v-card-title>
            <v-card-text class="flex flex-col gap-2.5">
              <v-text-field label="Lesson Name" v-model="editingLesson.name"></v-text-field>
            </v-card-text>
          </v-card>
          <div class="flex flex-wrap flex-row gap-2.5" v-if="editingLesson">
            <v-btn v-if="editingLesson.pages.length === 0" variant="tonal">No pages yet.</v-btn>
            <VueDraggable v-else v-model="editingLesson.pages" class="flex flex-wrap flex-row gap-2.5">
              <v-btn v-for="page in editingLesson.pages" :variant="editingPage === page ? 'flat' : 'tonal'" color="primary" @click="editingPage = page">{{ page.name }}</v-btn>
            </VueDraggable>
            <v-btn variant="tonal" color="success" @click="currentCourse.newPage(editingLesson)">Add Page</v-btn>
          </div>

          <!-- EDITING PAGE CARD -->
          <v-card class="px-2 py-3" v-if="editingPage">
            <v-card-title>
              <span>Page Details</span>
              <v-btn v-if="editingLesson"
                variant="flat"
                density="comfortable"
                color="red"
                class="float-right"
                @click="currentCourse.deletePage(editingLesson, editingPage) && (editingPage = undefined)">Delete Page "{{ editingPage.name }}"</v-btn>
            </v-card-title>
            <v-card-text class="flex flex-col gap-2.5">
              <v-text-field label="Page Name" v-model="editingPage.name"></v-text-field>
            </v-card-text>
          </v-card>
        </div>
      </Panel>
      <PanelResizeHandle style="min-height: 0.5em; min-width: 0.5em; background: #70707078;" />
      <Panel :defaultSize="67" :minSize="0">
        <LessonPageEditor v-if="editingPage" :page="editingPage" class="p-5"></LessonPageEditor>
      </Panel>
    </PanelGroup>
  </template>
  <template v-else>
    <v-btn variant="flat" color="success" @click="__DEVELOPMENT_ONLY_uploadXML()">LOAD COURSE XML</v-btn>
    <v-btn variant="flat" color="success" @click="__DEVELOPMENT_ONLY_createCourse()">CREATE NEW COURSE</v-btn>
  </template>
</template>

<script setup lang="ts">
import { EditorCourse, EditorLesson, EditorLessonPage, EditorLessonPageFrameType } from '@/core/editor/EditorCourse';
import LessonPageEditor from '@/core/editor/components/LessonPageEditor.vue';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
// @ts-expect-error
import { Panel, PanelGroup, PanelResizeHandle } from "vue-resizable-panels";
import { VueDraggable } from 'vue-draggable-plus';
import { downloadTextFile, uploadTextFile } from '@/core/utils/userFileIO.ts';
import CourseRenderer from '@/core/player/components/CourseRenderer.vue';
import { Server } from '@/core/api/Server.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { onBeforeRouteLeave, useRouter } from 'vue-router';

const props = defineProps<{ courseId: string }>();

const popupStore = usePopupStore();
const router = useRouter();
const { mobile } = useDisplay();

const unsavedChanges = ref<boolean>(false);

const currentCourse = ref<EditorCourse>();
const currentCourseSerialized = computed(() => currentCourse.value?.requestSerialize?.() ?? null);

watch(() => currentCourse.value, () => {
  unsavedChanges.value = true;
}, { deep: true, immediate: false });

const editingLesson = ref<EditorLesson>();
const editingPage = ref<EditorLessonPage>();

const currentPreviewingXML = ref<string | null>(null);
const currentPreviewingCourseRenderer = ref<InstanceType<typeof CourseRenderer> | null>(null);

// ============================ Actions and helpers ============================

async function loadCourse(xml: string) {
  currentCourse.value = new EditorCourse();
  currentCourse.value.parse(xml);
  editingLesson.value = currentCourse.value.lessons[0];
  editingPage.value = editingLesson.value.pages[0];

  // make sure that currentCourse is saturated before resetting unsavedChanges state
  await nextTick();
  unsavedChanges.value = false;
}

async function canLeave() {
  if (!unsavedChanges.value) return true;
  if (await popupStore.confirm('Leave WITHOUT saving changes?')) return true;
  
  return false;
}

async function actionPreview() {
  currentPreviewingXML.value = currentCourseSerialized.value;

  // ensure that XML data is saturated AND CourseRender is available BEFORE trying to navigate the cursor
  await nextTick();

  if (currentPreviewingCourseRenderer.value) {
    const lessonId = editingLesson.value?.getId?.();
    const pageId = editingPage.value?.getId?.();
    if (lessonId) {
      currentPreviewingCourseRenderer.value.setCursorById(lessonId, pageId);
    }
  }
}

function __DEVELOPMENT_ONLY_uploadXML() {
  uploadTextFile({
    accept: 'text/xml'
  }).then((file) => {
    if (file) {
      loadCourse(file.text);
    }
  })
}
function __DEVELOPMENT_ONLY_createCourse() {
  const course = new EditorCourse();
  course.newPage(course.newLesson()).addFrame(EditorLessonPageFrameType.Text);
  loadCourse(course.requestSerialize());
}
function __DEVELOPMENT_ONLY_downloadXML() {
  const value = currentCourseSerialized.value;
  if (!value) return alert('NO COURSE IS ACTIVELY EDITING');

  downloadTextFile(value, `CourseDataSave-${Date.now()}-${(currentCourse.value?.name ?? '').replace(/[^A-Za-z0-9]+/g, '_')}.xml`);
}

// ============================ Course data initializer ============================

watch(() => props.courseId, async (courseId) => {
  const text = (await Server.getCourse(courseId))?.data;
  if (!text) return;

  await loadCourse(text);
}, { immediate: true });

// ============================ Data loss prevention ============================

onBeforeRouteLeave(async () => {
  return await canLeave();
});

function beforeUnload(e: BeforeUnloadEvent) {
  if (!unsavedChanges.value) return;

  e.preventDefault();
  e.returnValue = true;
}

onMounted(() => {
  window.addEventListener('beforeunload', beforeUnload);
});

onUnmounted(() => {
  window.removeEventListener('beforeunload', beforeUnload);
});
</script>

<style scoped>
[data-panel-group-direction]:not([role="separator"]) {
  height: calc(100% - var(--v-layout-top)) !important;
  position: absolute !important;
}

[data-panel] {
  overflow: auto !important;
}
</style>