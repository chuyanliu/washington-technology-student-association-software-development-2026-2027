<template>
    <!-- quiz editor wrapper -->
    <div v-if="quiz" class="flex flex-col gap-1">
        <v-checkbox v-model="quiz.shuffle" label="Shuffle Questions" density="compact"></v-checkbox>
        <div class="flex flex-col gap-2.5">
            <VueDraggable v-model="quiz.questions" class="flex flex-col gap-2.5">

                <!-- loop through questions -->
                <div v-for="(question, index) in quiz.questions" :key="question.id">

                    <!-- question editor wrapper -->
                    <v-card class="border border-opacity-25 rounded-md py-1">
                        <v-card-title>Question {{ index + 1 }} <v-btn color="red" variant="flat" density="comfortable" class="float-right" @click="deleteQuestion(question)">Delete</v-btn></v-card-title>
                        <v-card-text class="flex flex-col gap-1">

                            <!-- question prompt -->
                            <div class="an-min">
                                <span><v-btn icon="mdi-information" class="mr-1" density="compact" size="sm" variant="plain" @click="popupStore.alert('Right click to insert images')"></v-btn>Prompt:</span>
                                <AutumnWrapper v-model="question.prompt" variant="min"></AutumnWrapper>
                            </div>

                            <!-- question answers -->
                            <v-checkbox v-model="question.shuffle" label="Shuffle Answers" density="compact"></v-checkbox>
                            <div class="flex flex-col gap-2.5">
                                <VueDraggable v-model="question.answers" class="flex flex-col gap-2.5">
                                    <div v-for="(answer, index) of question.answers" :key="answer.id" class="flex flex-row gap-2">
                                        <v-checkbox v-model="answer.correct" color="green" base-color="red" density="compact"></v-checkbox>
                                        <div class="an-min">
                                            <span>Answer {{ String.fromCharCode(index + 65) }}:</span>
                                            <AutumnWrapper v-model="answer.text" variant="min"></AutumnWrapper>
                                        </div>

                                        <!-- delete answer button -->
                                        <v-btn color="red" size="small" icon="mdi-trash-can" @click="deleteAnswer(question, answer)"></v-btn>
                                    </div>
                                </VueDraggable>

                                <!-- add answer button -->
                                <v-btn variant="tonal" @click="newAnswer(question)">New Answer</v-btn>
                            </div>

                        </v-card-text>
                    </v-card>

                </div>

            </VueDraggable>

            <!-- add question button -->
            <v-btn variant="tonal" @click="newQuestion()">New Question</v-btn>
        </div>
    </div>
    <div v-else-if="errorValue">
        {{ errorValue }}
    </div>
</template>

<script setup lang="ts">
import { PMLNode } from '@/core/PMLNode.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { stringifyIntermediate } from '@/core/utils/intermediateNode.ts';
import { parseXML } from '@/core/utils/parseXML.ts';
import { v4 } from 'uuid';
import { onMounted, ref, watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import AutumnWrapper from '../AutumnWrapper.vue';

const model = defineModel();

const popupStore = usePopupStore();

type QuizQuestion = {
    id: string,
    prompt: string,
    shuffle: boolean,
    multiple: boolean,
    answers: { id: string, text: string, correct: boolean }[]
}

type QuizData = {
    id: string,
    shuffle: boolean,
    questions: QuizQuestion[]
}

const initialized = ref<boolean>(false);
const errorValue = ref<string | null>(null);
const quiz = ref<QuizData>();

// ========================== FUNCTIONALITY ==========================

/** uses the model to return the serialized quiz data content */
function saveQuiz() {
    if (!initialized.value || !quiz.value || errorValue.value) return;

    // use the designated function to generate an xml string
    // copy only the required attributes
    const text = stringifyIntermediate({
        tag: 'Quiz',
        attributes: { id: quiz.value.id, shuffle: String(quiz.value.shuffle) },
        children: quiz.value.questions.map((question) => ({
            tag: 'Question',
            attributes: { id: question.id, shuffle: String(question.shuffle) },
            children: [
                // always append prompt first for consistency
                {
                    tag: 'Prompt',
                    reserializeWithXMLCompatibility: question.prompt
                },
                // question answers come after
                ...(question.answers.map((answer) => ({
                    tag: 'Answer',
                    attributes: { id: answer.id, correct: String(answer.correct) },
                    copyChildrenFromHTML: answer.text
                })) as Parameters<typeof stringifyIntermediate>[0][])
            ]
        })) as Parameters<typeof stringifyIntermediate>[0][]
    });

    // finally set the data to model's value
    model.value = text;
}

// propagate serialized value as soon as the quiz updates
watch(() => quiz.value, (() => saveQuiz()), { deep: true });

/** adds a new question with default options */
function newQuestion() {
    const question: QuizQuestion = {
        id: v4(),
        prompt: '',
        shuffle: true,
        multiple: false,
        answers: []
    };
    for (let i = 0; i < 4; i++) {
        newAnswer(question);
    }
    quiz.value!.questions.push(question);
}
/** deletes the selected question */
async function deleteQuestion(question: QuizQuestion) {
    if (!await popupStore.confirmDanger('Delete question? Cannot undo.')) return;

    const index = quiz.value!.questions.indexOf(question);
    if (index > -1) {
        quiz.value!.questions.splice(index, 1);
    }
}

/** adds a new answer under a question with default options */
function newAnswer(question: QuizQuestion) {
    question.answers.push({ id: v4(), text: '', correct: false });
}
/** deletes the selected answer under a question */
async function deleteAnswer(question: QuizQuestion, answer: QuizQuestion['answers'][number]) {
    if (!await popupStore.confirmDanger('Delete answer? Cannot undo.')) return;

    const index = question.answers.indexOf(answer);
    if (index > -1) {
        question.answers.splice(index, 1);
    }
}

// ========================== LIFECYCLE ==========================

onMounted(async () => {
    // ensure no errors are thrown in mount
    const parsed = encapsulateZod(() => {
        if (typeof model.value !== 'string') return;
        const xml = parseXML(model.value);

        // parse quiz root
        const quizPml = new PMLNode('Quiz', xml.documentElement);
        quiz.value = {
            id: quizPml.attributes.id,
            shuffle: quizPml.attributes.shuffle,
            questions: []
        };

        // select all quiz questions
        for (const child of quizPml.getRawNode().children) {
            const questionPml = new PMLNode('Question', child);
            const question: QuizQuestion = {
                id: questionPml.attributes.id,
                prompt: '',
                shuffle: questionPml.attributes.shuffle,
                multiple: questionPml.attributes.multiple,
                answers: []
            }

            // select all prompts and answers
            for (const subchild of child.children) {
                switch (subchild.tagName) {
                    case 'Prompt':
                        // directly transfer prompt content
                        question.prompt = subchild.innerHTML;
                        break;
                    case 'Answer':
                        // parse answer
                        const answerPml = new PMLNode('Answer', subchild);
                        question.answers.push({
                            id: answerPml.attributes.id,
                            text: answerPml.getRawNode().innerHTML,
                            correct: answerPml.attributes.correct
                        });
                        break;
                }
            }

            // append the actively parsed question
            quiz.value.questions.push(question);
        }
    });

    // show errors on screen and in console if something goes wrong
    if (parsed.errors.length > 0) {
        errorValue.value = `QuizNodeEditor: ${parsed.errors.length} error(s). The quiz editor will not be rendered, but your data will remain intact. Check console for more details.`
        console.error('QuizNodeEditor Error:', ...parsed.errors);
        return;
    }

    initialized.value = true;
});
</script>