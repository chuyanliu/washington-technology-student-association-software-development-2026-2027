<template>
    <div class="flex flex-col gap-5">
        <v-btn v-if="page.frames.length === 0" variant="tonal">No frames yet.</v-btn>
        <VueDraggable v-else v-model="page.frames" class="flex flex-col gap-5" handle=".handle">
            <v-card v-for="(frame, index) in page.frames" :key="frame.internalId" variant="flat">
                <v-card-text class="flex flex-row gap-2.5">
                    <div class="flex flex-col gap-2.5">
                        <v-btn class="handle" icon="mdi-dots-grid" variant="tonal"></v-btn>
                        <v-btn icon="mdi-trash-can" variant="flat" color="red" @click="page.deleteFrame(frame)"></v-btn>
                    </div>
                    <div class="flex-1 flex flex-col gap-5">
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

        <div class="flex flex-row gap-5">
            <v-btn class="flex-1" variant="tonal" @click="page.addFrame(EditorLessonPageFrameType.Text)">Add New Paragraph</v-btn>
            <v-btn class="flex-1" variant="tonal" @click="page.addFrame(EditorLessonPageFrameType.Node)">Add New Quiz</v-btn>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { EditorLessonPageFrameType, type EditorLessonPage } from '../EditorCourse.ts';
import QuizNodeEditor from './node-editors/QuizNodeEditor.vue';
import AutumnWrapper from './AutumnWrapper.vue';
import { VueDraggable } from 'vue-draggable-plus';

const props = defineProps<{
    page: EditorLessonPage
}>();

// onMounted(() => {
//     console.log(props.page);
// });
</script>