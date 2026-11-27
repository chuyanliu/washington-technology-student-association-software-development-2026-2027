<template>
    <div class="my-[1em] flex flex-col gap-2">
        <div class="pmlQuestion__container" v-for="({ question, prompt, answers }, index) in (questions as RuntimeQuestion[])">
            <div class="mb-1">
                <v-icon class="mr-1"
                    v-if="quizSubmitTime"
                    :icon="getQuestionCorrect(question as any) ? 'mdi-check' : 'mdi-close'"
                    :color="getQuestionCorrect(question) ? 'green' : 'red'"></v-icon>
                <span>{{ index + 1 }}. </span>
                <component :is="prompt"></component>
            </div>
            <div v-if="question.attributes.type === 'mcq'">
                <v-radio-group v-model="courseStoreData.quizData[getQuestionKey(question)]">
                    <div class="flex flex-col gap-1">
                        <v-radio v-for="([answer, answerRender], index) in answers"
                            :value="answer.attributes.id" density="compact"
                            :color="getAnswerColor(question, answer)"
                            :base-color="getAnswerColor(question, answer)"
                            :readonly="quizSubmitTime > 0">
                            <template #label>
                                <span class="ml-1">
                                    {{ `${String.fromCharCode(index + 65)}. ` }}<component :is="answerRender"></component>
                                </span>
                            </template>
                        </v-radio>
                    </div>
                </v-radio-group>
            </div>
        </div>
        <v-btn color="blue" :disabled="quizSubmitTime > 0" @click="submit()" variant="tonal">
            <template v-if="quizSubmitTime > 0">Submitted {{ dateTimeFormat.format(new Date(quizSubmitTime)) }}</template>
            <template v-else>Submit</template>
        </v-btn>
    </div>
</template>

<script setup lang="ts">
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { Mulberry32 } from '@/core/utils/Mulberry32.ts';
import { shuffleArray } from '@/core/utils/shuffleArray.ts';
import { safeJoinUuid } from '@/core/utils/uuidWithZod.ts';
import { computed, markRaw, onMounted, onUnmounted, ref, type Component, type Raw } from 'vue';
import z from 'zod';
import type { PMLAttributeShapes } from '../../../PMLAttributeShapes.ts';
import { PMLNode } from '../../../PMLNode.ts';
import { makePMLTextRenderer } from '../../PMLNodeRenderer.ts';
import { usePlayerCourseStore } from '../../stores/course.ts';
import { usePlayerSessionStore } from '../../stores/session.ts';

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
});

const props = defineProps<{
    _node: PMLNode<'Quiz'>,
    attributes: z.infer<typeof PMLAttributeShapes.Quiz>
}>();

const courseStore = usePlayerCourseStore();
const sessionStore = usePlayerSessionStore();

const courseStoreData = computed(() => courseStore.getData());

type RuntimeQuestion = {
    question: PMLNode<'Question'>;
    prompt: Raw<Component>;
    answers: Raw<[PMLNode<'Answer'>, Component][]>;
    correctAnswersId: string[];
}

// QUIZ PERSISTENCE ACCESS
const quizId = computed(() => props._node.attributes.id);
const quizSubmitTime = computed(() => courseStore.quizSubmitTime(quizId.value));
function getQuizSeed() {
    return courseStoreData.value.quizSeed[quizId.value] ?? (courseStoreData.value.quizSeed[quizId.value] = Math.floor(Math.random() * 1e6));
}

// QUESTION PERSISTENCE ACCESS
const questions = ref<RuntimeQuestion[]>([]);
function getQuestionKey(question: PMLNode<'Question'>) {
    return safeJoinUuid(quizId.value, question.attributes.id);
}
function getQuestionCorrect(question: PMLNode<'Question'>) {
    const questionData = questions.value.find(e => e.question.attributes.id === question.attributes.id);
    if (!questionData) return false;

    return questionData.correctAnswersId.includes(courseStoreData.value.quizData[getQuestionKey(question)]!);
}

// ANSWER PERSISTENCE ACCESS
function getAnswerColor(question: PMLNode<'Question'>, answer: PMLNode<'Answer'>) {
    return quizSubmitTime.value > 0 && (answer.attributes.correct || courseStoreData.value.quizData[getQuestionKey(question)] === answer.attributes.id) ? (answer.attributes.correct ? 'green' : 'red') : '';
}

function submit() {
    if (quizSubmitTime.value === 0) {
        sessionStore.activeQuizzes.delete(props._node);

        let correct = 0;
        for (const question of questions.value) {
            if (question.correctAnswersId.includes(courseStoreData.value.quizData[getQuestionKey(question.question as any)]!)) {
                correct++
            }
        }
        const percent = correct / questions.value.length;

        courseStore.submitQuiz(quizId.value, percent);
    }
}

onMounted(() => {
    const mulberry = new Mulberry32(getQuizSeed());

    for (const child of props._node.getRawNode().children) {
        if (child.tagName !== 'Question') continue;
        encapsulateZod(() => {
            let prompt;
            let answers: [PMLNode<'Answer'>, Component][] = [];
            let correctAnswersId: string[] = [];

            for (const subchild of child.children) {
                switch (subchild.tagName) {
                    case 'Prompt':
                        prompt = makePMLTextRenderer(subchild);
                        break;
                    case 'Answer':
                        const answer = new PMLNode('Answer', subchild);
                        answers.push([answer, makePMLTextRenderer(answer.getRawNode())]);
                        if (answer.attributes.correct) {
                            correctAnswersId.push(answer.attributes.id);
                        }
                        break;
                }
            }

            if (prompt && answers.length > 0 && correctAnswersId) {
                const questionNode = new PMLNode('Question', child);

                if (questionNode.attributes.shuffle) {
                    shuffleArray(answers, () => mulberry.next());
                }
                questions.value.push({
                    question: questionNode,
                    prompt: markRaw(prompt),
                    answers: markRaw(answers),
                    correctAnswersId: correctAnswersId,
                });
            }
        });
    }

    if (props._node.attributes.shuffle) {
        shuffleArray(questions.value, () => mulberry.next());
    }

    if (!quizSubmitTime.value) {
        sessionStore.activeQuizzes.add(props._node);
    }
});

onUnmounted(() => {
    sessionStore.activeQuizzes.delete(props._node);
});
</script>