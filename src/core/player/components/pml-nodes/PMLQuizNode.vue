<template>
    <!-- quiz wrapper -->
    <div class="my-[1em] flex flex-col gap-2">

        <!-- question -->
        <div v-for="({ question, prompt, answers }, index) in (runtimeQuestions as RuntimeQuestion[])">

            <!-- question prompt-->
            <div class="mb-1">
                <v-icon class="mr-1"
                    v-if="quizSubmitTime"
                    :icon="getQuestionCorrect(question as any) ? 'mdi-check' : 'mdi-close'"
                    :color="getQuestionCorrect(question) ? 'green' : 'red'"></v-icon>
                <span>{{ index + 1 }}. </span>
                <component :is="prompt"></component>
            </div>

            <!-- question answers -->
            <div v-if="question.attributes.type === 'mcq'">
                <v-radio-group v-model="courseStoreData.quizData[getQuestionKey(question.attributes.id)]">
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

        <!-- quiz status & actions -->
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

// create a single datetime formatter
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

// ========================== FUNCTIONALITY ==========================

// ------------ QUIZ PERSISTENCE ACCESS ------------

const quizId = computed(() => props._node.attributes.id);
const quizSubmitTime = computed(() => courseStore.quizSubmitTime(quizId.value));

/** @returns the seed associated with this quiz */
function getQuizSeed() {
    // get the stored seed
    return courseStoreData.value.quizSeed[quizId.value] ??
        // or generate a new one (and store it)
        (courseStoreData.value.quizSeed[quizId.value] = Math.floor(Math.random() * 1e6));
}

// ------------ QUESTION PERSISTENCE ACCESS ------------

const runtimeQuestions = ref<RuntimeQuestion[]>([]);

/** @returns the quizData indexer key for the given question */
function getQuestionKey(questionId: string) {
    // use the safe join function to ensure uniqueness
    return safeJoinUuid(quizId.value, questionId);
}
/** @returns the response to the question given */
function getQuestionResponse(questionId: string) {
    return courseStoreData.value.quizData[getQuestionKey(questionId)] ?? null;
}
/** @returns whether or not the given question is correct */
function getQuestionCorrect(question: PMLNode<'Question'>) {
    // find the associated question data when given a Question PMLNode
    const questionData = runtimeQuestions.value.find(e => e.question.attributes.id === question.attributes.id);

    // if the data is not found, then assume it's not correct
    if (!questionData) return false;

    // return whether or not the correct answers cache has the current response
    return questionData.correctAnswersId.includes(getQuestionResponse(question.attributes.id)!);
}

// ------------ ANSWER PERSISTENCE ACCESS ------------

/** @returns the color which this question's icons should be displayed as */
function getAnswerColor(question: PMLNode<'Question'>, answer: PMLNode<'Answer'>) {
    // if the quiz is NOT submitted, then don't show any colors
    if (quizSubmitTime.value <= 0) return '';

    // if the quiz IS submitted, then show answer colors
    return (
        // show both the correct answer
        answer.attributes.correct ||

        // and the answer chosen by the user
        getQuestionResponse(question.attributes.id) === answer.attributes.id
    ) ? (
        // and assign the right color to each answer based on its correctness    
        answer.attributes.correct ? 'green' : 'red'
    ) : '';
}

// ------------ QUIZ ACTIONS ------------

/**
 * if not yet submitted, submits the current quiz
 * @returns the success state
 */
function submit() {
    if (quizSubmitTime.value <= 0) {
        // remove quiz from navblocking quizzes
        sessionStore.activeQuizzes.delete(props._node);

        // count correct answers
        let correct = 0;
        for (const runtimeQuestion of runtimeQuestions.value) {
            // ensure the user answer is in the correct answers before adding it to score
            if (
                runtimeQuestion.correctAnswersId.includes(
                    getQuestionResponse(runtimeQuestion.question.attributes.id)!
                )
            ) {
                correct++;
            }
        }
        // calculate score percent
        const percent = correct / runtimeQuestions.value.length;

        // store the submitted quiz alongside its score percent
        courseStore.submitQuiz(quizId.value, percent);

        // return success
        return true;
    }

    // return failure
    return false;
}

// ========================== LIFECYCLE ==========================

onMounted(() => {
    // initialize pseudorandom class with current quiz's seed
    const mulberry = new Mulberry32(getQuizSeed());

    // loop and parse all children of the Quiz node
    for (const child of props._node.getRawNode().children) {
        // ensure that the child is a Question node
        if (child.tagName !== 'Question') continue;

        // capture but ignore errors during viewer-facing renderer
        encapsulateZod(() => {
            let prompt;
            let answers: [PMLNode<'Answer'>, Component][] = [];
            let correctAnswersId: string[] = [];

            // find all Prompts and Answers from the current question
            for (const subchild of child.children) {
                switch (subchild.tagName) {
                    case 'Prompt':
                        // set prompt to a safe text renderer component instance
                        prompt = makePMLTextRenderer(subchild);
                        break;
                    case 'Answer':
                        // parse the answer through the PMLNode class to ensure validity
                        const answer = new PMLNode('Answer', subchild);

                        // add the parsed answer alongside its safe text renderer into the memory
                        answers.push([answer, makePMLTextRenderer(answer.getRawNode())]);

                        // store the computed correct answers to the memory
                        if (answer.attributes.correct) {
                            correctAnswersId.push(answer.attributes.id);
                        }
                        break;
                }
            }

            // ensure that the question has a prompt and answers before rendering
            // questions may have zero correct answers and still be considered valid
            if (prompt && answers.length > 0) {
                // parse the question through PMLNode class to ensure validity
                const questionNode = new PMLNode('Question', child);

                // check if the question has shuffled answers
                if (questionNode.attributes.shuffle) {
                    // use pseudorandom instance to shuffle answers
                    shuffleArray(answers, () => mulberry.next());
                }

                // add the question to the questions reactive list
                runtimeQuestions.value.push({
                    question: questionNode,
                    prompt: markRaw(prompt), // marked raw due to prompt being a component instance
                    answers: markRaw(answers), // marked raw due to answers not needing reactivity
                    correctAnswersId: correctAnswersId,
                });
            }
        });
    }

    // check if the quiz has shuffled questions
    if (props._node.attributes.shuffle) {
        // use pseudorandom instance to shuffle questions
        shuffleArray(runtimeQuestions.value, () => mulberry.next());
    }

    // ensure quiz is not yet submitted...
    if (!quizSubmitTime.value) {
        // ...before tracking it as an navblocking quiz
        sessionStore.activeQuizzes.add(props._node);
    }
});

onUnmounted(() => {
    // remove this quiz from navblocking quizzes
    sessionStore.activeQuizzes.delete(props._node);
});
</script>