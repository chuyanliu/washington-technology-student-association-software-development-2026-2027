<template>
    <div class="pmlQuestion">
        <div class="pmlQuestion__prompt">
            <v-icon v-if="submitted" :icon="correct ? 'mdi-check' : 'mdi-close'" :color="correct ? 'green' : 'red'"></v-icon>
            <component :is="makePMLChildRenderer(promptRaw)"></component>
        </div>
        <div class="pmlQuestion__answers" v-if="props._node.attributes.type === 'mcq'">
            <v-radio-group v-model="currentAnswerId">
                <v-radio v-for="(answer, index) in answers"
                    :value="answer.attributes.id" density="comfortable"
                    :color="submitted && (answer.attributes.correct || currentAnswerId === answer.attributes.id) ? (answer.attributes.correct ? 'green' : 'red') : ''"
                    :base-color="submitted && (answer.attributes.correct || currentAnswerId === answer.attributes.id) ? (answer.attributes.correct ? 'green' : 'red') : ''"
                    :readonly="submitted">
                    <template #label>
                        {{ `${String.fromCharCode(index + 65)}. ` }}<component :is="makePMLChildRenderer(answer as PMLNode<any>)"></component>
                    </template>
                </v-radio>
            </v-radio-group>
        </div>
    </div>
</template>

<script setup lang="ts">
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { type RawMLNode } from '@/core/MLNode.ts';
import type { PMLAttributeShapes } from '@/core/PMLAttributeShapes';
import { makePMLChildRenderer, PMLNode } from '@/core/PMLNode.ts';
import { computed, onMounted, ref, watch } from 'vue';
import z from 'zod';
import { arrayShuffle } from '@/core/utils/ArrayShuffle.ts';
import { usePageStore } from '@/stores/page.ts';

const props = defineProps<{
    _node: PMLNode<'Question'>,
    attributes: z.infer<typeof PMLAttributeShapes.Question>
}>();
const page = usePageStore();

const emit = defineEmits(['data']);

const promptRaw = ref<RawMLNode>();
const answers = ref<PMLNode<'Answer'>[]>([]);

const currentAnswerId = ref<string | null>(page.state.questions[props.attributes.id] ?? null);
const correctAnswerId = computed(() => answers.value.find(e => e.attributes.correct)?.attributes?.id);
const submitted = computed(() => page.state.questionsSubmitted);
const correct = computed(() => currentAnswerId.value === correctAnswerId.value);
watch(() => currentAnswerId.value, (v) => {
    page.state.questions[props.attributes.id] = v;
});


onMounted(() => {
    console.log('props', props, props._node, props.attributes);

    answers.value = [];

    encapsulateZod(() => {
        for (const child of props._node.getRawNode().children) {
            switch (child.tagName) {
                case 'Answer':
                    answers.value.push(new PMLNode('Answer', child));
                    break;
                case 'Prompt':
                    promptRaw.value = child;
                    break;
                default:
                    console.warn('unknown child of question', child);
            }
        }
    });

    if (props.attributes.shuffle) {
        arrayShuffle(answers.value);
    }

    console.log(answers.value);
});

</script>