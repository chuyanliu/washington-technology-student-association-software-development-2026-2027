<template>
  <template v-if="currentCourse">
    <v-app-bar>
      <v-app-bar-nav-icon icon="mdi-chevron-left"></v-app-bar-nav-icon>
      <v-app-bar-title>
        <span>Editing: {{ currentCourse.name ?? 'Untitled' }}</span>
        <div class="float-right">
          <v-btn @click="__DEVELOPMENT_ONLY_downloadXML()" color="red" variant="flat">Download Course XML (**ONLY FOR DEVELOPMENT VERSION** YOU GUYS NEED TO USE THIS BUTTON OFTEN TO SAVE YOUR PROGRESS!)</v-btn>
        </div>
      </v-app-bar-title>
    </v-app-bar>

    <PanelGroup :direction="mobile ? 'vertical' : 'horizontal'">
      <Panel :defaultSize="50" :minSize="0">
        <div class="flex flex-col gap-5 p-5">
          <!-- EDITING COURSE CARD -->
          <v-card class="px-2 py-3">
            <v-card-title>Course Details</v-card-title>
            <v-card-text class="flex flex-col gap-2.5">
              <v-text-field label="Course Name" v-model="currentCourse.name"></v-text-field>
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
                variant="flat" density="comfortable"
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
                variant="flat" density="comfortable"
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
      <Panel :defaultSize="50" :minSize="0">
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
import { EditorCourse, EditorLesson, EditorLessonPage } from '@/core/editor/EditorCourse';
import LessonPageEditor from '@/core/editor/components/LessonPageEditor.vue';
import { computed, onMounted, ref } from 'vue';
import { useDisplay } from 'vuetify';
// @ts-expect-error
import { Panel, PanelGroup, PanelResizeHandle } from "vue-resizable-panels";
import { VueDraggable } from 'vue-draggable-plus';
import { downloadTextFile, uploadTextFile } from '@/core/utils/userFileIO.ts';
import { fromIntermediate } from '@/core/utils/intermediateNode.ts';
import { v4 } from 'uuid';

const { mobile } = useDisplay();

const unsavedChanges = ref<boolean>(false);

const currentCourse = ref<EditorCourse>();

const editingLesson = ref<EditorLesson>();
const editingPage = ref<EditorLessonPage>();

function loadCourse(xml: string) {
  currentCourse.value = new EditorCourse();
  currentCourse.value.parse(xml);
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
  loadCourse(new EditorCourse().requestSerialize());
}
function __DEVELOPMENT_ONLY_downloadXML() {
  if (!currentCourse.value) return alert('NO COURSE IS ACTIVELY EDITING');

  const value = currentCourse.value.requestSerialize();
  downloadTextFile(value, `CourseDataSave-${Date.now()}-${(currentCourse.value?.name ?? '').replace(/[^A-Za-z0-9]+/g, '_')}.xml`);
}

onMounted(() => {
});
</script>

<style>
[data-panel-group-direction]:not([role="separator"]) {
  height: calc(100% - var(--v-layout-top)) !important;
  position: absolute !important;
}

[data-panel] {
  overflow: auto !important;
}
</style>