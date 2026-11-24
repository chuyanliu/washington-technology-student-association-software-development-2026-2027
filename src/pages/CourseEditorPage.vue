<template>
  <template v-if="currentPreviewingXML">
    <CourseRenderer ref="currentPreviewingCourseRenderer" :xml="currentPreviewingXML" :preview="true" @exit="currentPreviewingXML = null"></CourseRenderer>
  </template>
  <template v-else-if="currentCourse">
    <v-app-bar>
      <v-app-bar-nav-icon class="left-1.5" icon="mdi-chevron-left" @click="$router.back()"></v-app-bar-nav-icon>
      <v-app-bar-title>
        <div class="flex flex-row w-full gap-2">
          <div class="flex items-center flex-1 overflow-hidden">
            <div class="overflow-hidden w-full text-ellipsis">Editing: {{ currentCourse.name ?? 'Untitled' }}</div>
          </div>
          <div class="flex flex-1 flex-row justify-end gap-2 float-right pr-4">
            <v-btn @click="actionUploadXML()" variant="tonal">Import</v-btn>
            <v-btn @click="actionDownloadXML()" variant="tonal">Export</v-btn>
            <v-btn @click="actionSave()" :color="unsavedChanges ? 'success' : ''" :variant="unsavedChanges ? 'flat' : 'tonal'">Save</v-btn>
            <v-btn @click="actionPreview()" color="primary" variant="flat">Preview</v-btn>
          </div>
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
            <v-btn variant="tonal" color="" @click="currentCourse.newLesson()" icon="mdi-plus" density="comfortable"></v-btn>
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
                @click="currentCourse.deleteLesson(editingLesson).then((yes) => yes && (editingLesson = undefined, editingPage = undefined))">Delete Lesson "{{ editingLesson.name }}"</v-btn>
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
            <v-btn variant="tonal" color="" @click="currentCourse.newPage(editingLesson)" icon="mdi-plus" density="comfortable"></v-btn>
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
                @click="currentCourse.deletePage(editingLesson, editingPage).then((yes) => yes && (editingPage = undefined))">Delete Page "{{ editingPage.name }}"</v-btn>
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
  <template v-else>Unable to load the requested course for editing</template>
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
import { onBeforeRouteLeave } from 'vue-router';
import router from '@/router/index.ts';

const props = defineProps<{ courseId?: string, create?: boolean }>();

const popupStore = usePopupStore();
const { mobile } = useDisplay();

const unsavedChanges = ref<boolean>(false);
const bypassCurrentCourseUpdates = ref<boolean>(false);

const currentCourse = ref<EditorCourse>();
const currentCourseSerialized = computed(() => currentCourse.value?.requestSerialize?.() ?? null);

watch(() => currentCourse.value, () => {
  if (bypassCurrentCourseUpdates.value) {
    bypassCurrentCourseUpdates.value = false;
    return;
  }
  unsavedChanges.value = true;
}, { deep: true, immediate: false });

const editingLesson = ref<EditorLesson>();
const editingPage = ref<EditorLessonPage>();

const currentPreviewingXML = ref<string | null>(null);
const currentPreviewingCourseRenderer = ref<InstanceType<typeof CourseRenderer> | null>(null);

// ============================ Actions and helpers ============================

async function loadCourse(xml: string, enforceCourseId?: string, enforceAuthorId?: string) {
  currentCourse.value = new EditorCourse();
  const parseSuccess = currentCourse.value.parse(xml);

  // if overwriting current course, then make sure to apply the desired uuids
  if (enforceCourseId) {
    currentCourse.value.setId(enforceCourseId);
  }
  if (enforceAuthorId) {
    currentCourse.value.authorId = enforceAuthorId;
  }

  editingLesson.value = currentCourse.value.lessons[0];
  editingPage.value = editingLesson.value.pages[0];

  if (!parseSuccess) {
    await popupStore.alert('Unable to parse the requested course data. Check console for more details.');
    return;
  }
}

async function canLeave() {
  if (!unsavedChanges.value) return true;
  if (await popupStore.confirmDanger('Leave WITHOUT saving changes?', 'Unsaved Changes')) return true;

  return false;
}

function actionUploadXML() {
  uploadTextFile({ accept: '.cml' }).then(async (file) => {
    if (!currentCourse.value) return;

    if (file) {
      if (unsavedChanges.value && (await popupStore.confirmDanger('Replace current course with uploaded file WITHOUT saving changes?', 'Unsaved Changes'))) return true;
      loadCourse(file.text, currentCourse.value.getId(), currentCourse.value.authorId);
    }
  })
}

function actionDownloadXML() {
  const value = currentCourseSerialized.value;
  if (!value) return popupStore.alert('Unable to download course data.');

  downloadTextFile(value, `CourseDataSave-${Date.now()}-${(currentCourse.value?.name ?? '').replace(/[^A-Za-z0-9]+/g, '_')}.cml`);
}

async function actionSave() {
  const value = currentCourseSerialized.value;
  if (!currentCourse.value || !value) return popupStore.alert('Unable to save course.');

  const result = await Server.updateCourse(currentCourse.value.getId(), value);
  if (result.errors) {
    console.error('Error while saving course to server:', result.errors);
    await popupStore.alert('Error while saving course to server. Check console for more details.');
    return;
  }
  unsavedChanges.value = false;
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

// ============================ Course data initializer ============================

let lastPendingNewCreation: string | null = null;

watch(() => [props.courseId, props.create] as const, async ([courseId, create]) => {
  console.log('watcher', courseId, create);
  bypassCurrentCourseUpdates.value = true;
  if (courseId) {
    // reset state
    currentCourse.value = undefined;

    // if there was a rerouted create call, then use the newly
    // generated course instead of calling server api for it.
    const text = lastPendingNewCreation ?? (await Server.getCourse(courseId))?.data;
    if (!text) return;

    // reset the creation state
    lastPendingNewCreation = null;

    // finally load the desired course
    await loadCourse(text);
  } else if (create) {
    // during create mode, a new course is created
    const course = new EditorCourse();
    // and a new lesson, page, and frame are added for a boilerplate
    course.newPage(course.newLesson()).addFrame(EditorLessonPageFrameType.Text);
    // and finally the serialized version is stored in the creation state.
    lastPendingNewCreation = course.requestSerialize();

    // change the url and trigger the creation state to populate
    await router.replace(`/editor/${course.getId()}`);
  }
  bypassCurrentCourseUpdates.value = false;
}, { immediate: true });

// ============================ Data loss prevention ============================

onBeforeRouteLeave(async () => {
  // before leaving, check if the action is permitted
  return await canLeave();
});

function beforeUnload(e: BeforeUnloadEvent) {
  // only stop close tab / nav away if unsaved changes exist
  if (!unsavedChanges.value) return;

  e.preventDefault();
  e.returnValue = true;
}

onMounted(() => {
  // add nav protection
  window.addEventListener('beforeunload', beforeUnload);
});

onUnmounted(() => {
  // remove nav protection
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