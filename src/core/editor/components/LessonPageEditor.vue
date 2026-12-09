<template>
    <!-- lesson page editor wrapper -->
    <div class="flex flex-col gap-5 editor-show-invisible-nodes">

        <!-- show an indicator if there are no frames-->
        <v-btn v-if="page.frames.length === 0" variant="tonal">No frames yet.</v-btn>

        <!-- else show the frame list -->
        <VueDraggable v-else v-model="page.frames" class="flex flex-col gap-5" handle=".handle">
            <v-card v-for="frame in page.frames" :key="frame.internalId" variant="flat">
                <v-card-text class="flex flex-row gap-2.5">
                    <div class="flex flex-col gap-2.5">
                        <v-btn class="handle" icon="mdi-dots-grid" variant="tonal"></v-btn>
                        <v-btn icon="mdi-trash-can" variant="flat" color="red" @click="promptDeleteFrame(page, frame)"></v-btn>
                    </div>
                    <div class="flex-1 flex flex-col gap-5 overflow-auto">
                        <template v-if="frame.getType() === EditorLessonPageFrameType.Node">
                            <QuizNodeEditor v-model="frame.data"></QuizNodeEditor>
                        </template>
                        <template v-if="frame.getType() === EditorLessonPageFrameType.Text">
                            <AutumnWrapper v-model="(frame.data as any)" variant="normal"></AutumnWrapper>
                        </template>
                    </div>
                </v-card-text>
            </v-card>
        </VueDraggable>

        <!-- add control buttons -->
        <div class="flex flex-row gap-5">
            <v-btn class="flex-1" variant="tonal" @click="page.addFrame(EditorLessonPageFrameType.Text)">Add New Paragraph</v-btn>
            <v-btn class="flex-1" variant="tonal" @click="page.addFrame(EditorLessonPageFrameType.Node)">Add New Quiz</v-btn>
        </div>

    </div>
</template>

<script setup lang="ts">
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { VueDraggable } from 'vue-draggable-plus';
import { EditorLessonPageFrame, EditorLessonPageFrameType, type EditorLessonPage } from '../EditorCourse.ts';
import AutumnWrapper from './AutumnWrapper.vue';
import QuizNodeEditor from './node-editors/QuizNodeEditor.vue';

const props = defineProps<{ page: EditorLessonPage }>();

const popupStore = usePopupStore();

// ========================== FUNCTIONALITY ==========================

/** requests confirmation from the user before deleting a frame from a page */
async function promptDeleteFrame(page: EditorLessonPage, frame: EditorLessonPageFrame) {
    if (!await popupStore.confirmDanger(
        `Are you sure you want to delete Frame@${frame.internalId} (Type:${frame.getType()})? You CANNOT undo this action!`
    )) return;

    // perform the deletion
    page.deleteFrame(frame);
}
</script>