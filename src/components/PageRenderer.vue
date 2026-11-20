<template>
    <div>
        <div>{{ page.attributes.name }}</div>
        <div class="pageRenderer__wrapper">
            <component :is="Component"></component>
        </div>
        <div class="pageRenderer__footer">
            <v-btn color="blue" :disabled="pageStore.state.questionsSubmitted" @click="pageStore.state.questionsSubmit()" variant="tonal">Submit</v-btn>
        </div>
        <!-- <teleport to="body">
            <popup v-model="popupQuestionsWarning"></popup>
        </teleport> -->
    </div>
</template>

<script setup lang="ts">
import type { CMLNode } from '@/core/CMLNode';
import { makePMLChildRenderer } from '@/core/PMLNode';
import { usePageStore } from '@/stores/page.ts';
import { onMounted, ref } from 'vue';

const props = defineProps<{ page: CMLNode<'Page'> }>();
const pageStore = usePageStore();

const Component = makePMLChildRenderer(props.page);

// const popupQuestionsWarning = ref(false);
onMounted(() => {

});
</script>