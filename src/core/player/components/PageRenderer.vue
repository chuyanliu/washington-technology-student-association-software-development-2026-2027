<template>
    <div class="flex flex-col gap-4">
        <template v-if="page">
            <div class="pageRenderer__wrapper flex flex-col gap-4" >
                <component :is="Component"></component>
            </div>
            <!-- <teleport to="body">
            <popup v-model="popupQuestionsWarning"></popup>
        </teleport> -->
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import type { CMLNode } from '../../CMLNode';
import { makePMLChildRenderer } from '../PMLNodeRenderer.ts';

const props = defineProps<{ page?: CMLNode<'Page'> }>();

const Component = computed(() => makePMLChildRenderer(props.page?.getRawNode?.()));

// const popupQuestionsWarning = ref(false);
onMounted(() => {

});
</script>