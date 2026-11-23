<template>
    <template v-if="quiz">
        <div v-for="(question, index) in quiz.questions">
            <v-card class="border border-opacity-25 rounded-md py-1">
                <v-card-title>Question {{ index + 1 }} <v-btn color="red" variant="outlined" density="comfortable" class="float-right" @click="deleteQuestion(question)">Delete</v-btn></v-card-title>
                <v-card-text class="flex flex-col gap-2.5">
                    <div class="an-min">
                        <span>Prompt:</span>
                        <AutumnWrapper v-model="question.prompt" variant="min"></AutumnWrapper>
                    </div>

                    <div v-for="(answer, index) of question.answers" class="flex flex-row gap-2">
                        <v-checkbox v-model="answer.correct" color="green" base-color="red" density="compact"></v-checkbox>
                        <div class="an-min">
                            <span>Answer {{ String.fromCharCode(index + 65) }}:</span>
                            <AutumnWrapper v-model="answer.text" variant="min"></AutumnWrapper>
                        </div>
                    </div>
                </v-card-text>
            </v-card>
        </div>
        <v-btn variant="tonal" @click="newQuestion()">New Question</v-btn>
    </template>
</template>

<script setup lang="ts">
import { PMLNode } from '@/core/PMLNode.ts';
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { fromIntermediate } from '@/core/utils/intermediateNode.ts';
import { parseXML } from '@/core/utils/parseXML.ts';
import { nextTick, onMounted, ref, watch } from 'vue';
import AutumnWrapper from '../AutumnWrapper.vue';
import { v4 } from 'uuid';

const model = defineModel();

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
const error = ref<string | null>(null);
const quiz = ref<QuizData>();

function saveQuiz() {
    if (!initialized.value || !quiz.value || error.value) return;

    const text = fromIntermediate({
        tag: 'Quiz',
        attributes: { id: quiz.value.id, shuffle: String(quiz.value.shuffle) },
        children: quiz.value.questions.map((question) => ({
            tag: 'Question',
            attributes: { id: question.id, shuffle: String(question.shuffle) },
            children: [
                {
                    tag: 'Prompt',
                    copyChildrenFromHTML: question.prompt
                },
                ...(question.answers.map((answer) => ({
                    tag: 'Answer',
                    attributes: { id: answer.id, correct: String(answer.correct) },
                    copyChildrenFromHTML: answer.text
                })) as Parameters<typeof fromIntermediate>[0][])
            ]
        })) as Parameters<typeof fromIntermediate>[0][]
    });

    model.value = text;
}

watch(() => quiz.value, () => {
    saveQuiz();
}, { deep: true });

function newQuestion() {
    quiz.value!.questions.push({
        id: v4(),
        prompt: '',
        shuffle: false,
        multiple: false,
        answers: [{ id: v4(), text: '', correct: false }, { id: v4(), text: '', correct: false }, { id: v4(), text: '', correct: false }, { id: v4(), text: '', correct: false }]
    });
}
function deleteQuestion(question: QuizQuestion) {
    const index = quiz.value!.questions.indexOf(question);
    if (index > -1) {
        quiz.value!.questions.splice(index, 1);
    }
}

onMounted(async () => {
    const parsed = encapsulateZod(() => {
        if (typeof model.value !== 'string') return;
        const xml = parseXML(model.value);

        const quizPml = new PMLNode('Quiz', xml.documentElement);
        quiz.value = {
            id: quizPml.attributes.id,
            shuffle: quizPml.attributes.shuffle,
            questions: []
        };

        for (const child of quizPml.getRawNode().children) {
            const questionPml = new PMLNode('Question', child);
            const question: QuizQuestion = {
                id: questionPml.attributes.id,
                prompt: '',
                shuffle: questionPml.attributes.shuffle,
                multiple: questionPml.attributes.multiple,
                answers: []
            }
            for (const subchild of child.children) {
                switch (subchild.tagName) {
                    case 'Prompt':
                        question.prompt = subchild.innerHTML;
                        break;
                    case 'Answer':
                        const answerPml = new PMLNode('Answer', subchild);
                        question.answers.push({
                            id: answerPml.attributes.id,
                            text: answerPml.getRawNode().innerHTML,
                            correct: answerPml.attributes.correct
                        });
                        break;
                }
            }
            quiz.value.questions.push(question);
        }
    });
    if (parsed.errors.length > 0) {
        error.value = `QuizNodeEditor: ${parsed.errors.length} error(s). The quiz editor will not be rendered, but your data will remain intact. Check console for more details.`
        console.error('QuizNodeEditor Error:', ...parsed.errors);
        return;
    }
    console.log(quiz.value);

    await nextTick();

    initialized.value = true;
})
</script>