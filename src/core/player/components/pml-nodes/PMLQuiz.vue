<template>
    <div class="pmlQuestion" v-for="{ question, prompt, answers } in (questions as RuntimeQuestion[])">
        <div class="pmlQuestion__prompt">
            <v-icon v-if="quizSubmitted" :icon="getQuestionCorrect(question as any) ? 'mdi-check' : 'mdi-close'" :color="getQuestionCorrect(question) ? 'green' : 'red'"></v-icon>
            <component :is="prompt"></component>
        </div>
        <div class="pmlQuestion__answers" v-if="question.attributes.type === 'mcq'">
            <v-radio-group v-model="courseStoreData.quizData[getQuestionKey(question)]">
                <v-radio v-for="([answer, answerRender], index) in answers"
                    :value="answer.attributes.id" density="comfortable"
                    :color="getAnswerColor(question, answer)"
                    :base-color="getAnswerColor(question, answer)"
                    :readonly="quizSubmitted">
                    <template #label>
                        {{ `${String.fromCharCode(index + 65)}. ` }}<component :is="answerRender"></component>
                    </template>
                </v-radio>
            </v-radio-group>
        </div>
    </div>
    <v-btn color="blue" :disabled="quizSubmitted" @click="submit()" variant="tonal">Submit</v-btn>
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

const props = defineProps<{
    _node: PMLNode<'Quiz'>,
    attributes: z.infer<typeof PMLAttributeShapes.Quiz>
}>();

const courseStore = usePlayerCourseStore();
const sessionStore = usePlayerSessionStore();
(window as any).session = sessionStore;

const courseStoreData = computed(() => courseStore.getData());

type RuntimeQuestion = {
    question: PMLNode<'Question'>;
    prompt: Raw<Component>;
    answers: Raw<[PMLNode<'Answer'>, Component][]>;
    correctAnswersId: string[];
}

// QUIZ PERSISTENCE ACCESS
const quizId = computed(() => props._node.attributes.id);
const quizSubmitted = computed(() => courseStore.quizIsSubmitted(quizId.value));
function getQuizSeed() {
    return courseStoreData.value.quizSeed[quizId.value] ?? (courseStoreData.value.quizSeed[quizId.value] = Math.floor(Math.random() * 10000));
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
function getQuestionSeed(question: PMLNode<'Question'>) {
    const questionKey = getQuestionKey(question);
    return courseStoreData.value.quizSeed[questionKey] ?? (courseStoreData.value.quizSeed[questionKey] = Math.floor(Math.random() * 10000));
}

// ANSWER PERSISTENCE ACCESS
function getAnswerColor(question: PMLNode<'Question'>, answer: PMLNode<'Answer'>) {
    return quizSubmitted.value && (answer.attributes.correct || courseStoreData.value.quizData[getQuestionKey(question)] === answer.attributes.id) ? (answer.attributes.correct ? 'green' : 'red') : '';
}

function submit() {
    if (!quizSubmitted.value) {
        sessionStore.activeQuizzes.delete(props._node);
        courseStore.submitQuiz(quizId.value);
    }
}

onMounted(() => {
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
                    const mulberry = new Mulberry32(getQuestionSeed(questionNode));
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
        const mulberry = new Mulberry32(getQuizSeed());
        shuffleArray(questions.value, () => mulberry.next());
    }

    if (!quizSubmitted.value) {
        sessionStore.activeQuizzes.add(props._node);
    }
});

onUnmounted(() => {
    sessionStore.activeQuizzes.delete(props._node);
});
</script>