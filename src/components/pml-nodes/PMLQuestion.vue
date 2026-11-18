<template>
    <div class="pmlQuestion">
        <div class="pmlQuestion__prompt">
            <component :is="makePMLChildRenderer(promptRaw)"></component>
        </div>
        <div class="pmlQuestion__answers" v-if="props._node.attributes.type === 'mcq'">
            <div v-for="(answer, index) in answers">
                {{ `${String.fromCharCode(index + 65)}. ` }}<component :is="makePMLChildRenderer(answer as PMLNode<any>)"></component>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { encapsulateZod } from '@/core/utils/encapsulateZod.ts';
import { type RawMLNode } from '@/core/MLNode.ts';
import type { PMLAttributeShapes } from '@/core/PMLAttributeShapes';
import { makePMLChildRenderer, PMLNode } from '@/core/PMLNode.ts';
import { onMounted, ref } from 'vue';
import z from 'zod';

const props = defineProps<{
    _node: PMLNode<'Question'>,
    attributes: z.infer<typeof PMLAttributeShapes.Question>
}>();

const promptRaw = ref<RawMLNode>();
const answers = ref<PMLNode<'Answer'>[]>([]);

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

    console.log(answers.value);
});

</script>