<template>
    <div class="flex flex-col gap-4">
        <template v-if="page">
            <div class="pageRenderer__wrapper flex flex-col gap-4" >
                <component :is="Component"></component>
            </div>
            <div v-if="page.attributes.type === 'quiz'" class="pageRenderer__footer">
                <v-btn color="blue" :disabled="pageStore.state.questionsSubmitted" @click="pageStore.state.questionsSubmit()" variant="tonal">Submit</v-btn>
            </div>
            <!-- <teleport to="body">
            <popup v-model="popupQuestionsWarning"></popup>
        </teleport> -->
        </template>
    </div>
</template>

<script setup lang="ts">
import type { CMLNode } from '@/core/CMLNode';
import { makePMLChildRenderer } from '@/core/PMLNode';
import { usePageStore } from '@/stores/page.ts';
import { computed, onMounted } from 'vue';

const props = defineProps<{ page?: CMLNode<'Page'> }>();
const pageStore = usePageStore();

const Component = computed(() => makePMLChildRenderer(props.page));

// const popupQuestionsWarning = ref(false);
onMounted(() => {

});
</script>