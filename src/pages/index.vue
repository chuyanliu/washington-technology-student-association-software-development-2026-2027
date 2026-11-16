<template>
  <VTextarea v-model="xml"></VTextarea>
  <IntermediateTreeRenderer v-if="tree" :node="tree"></IntermediateTreeRenderer>
</template>

<script lang="ts" setup>
import IntermediateTreeRenderer from '@/components/IntermediateTreeRenderer.vue';
import { toIntermediateTree, type IntermediateNode } from '@/core/IntermediateTreeGenerator.ts';
import { ref, watch } from 'vue';

const xml = ref<string>(`<LessonSlide>
  <Title>Lesson 1 Slide 1</Title>
  <Body>
    <Pedigree seed="500">
      <Pedigree-Locate indicies="1,2,3,1,0">
        <Label>This is labeled</Label>
      </Pedigree-Locate>
    </Pedigree>
    <Text>Text description goes here</Text>
  </Body>
</LessonSlide>`);
const tree = ref<IntermediateNode>();

watch(() => xml.value, (text) => {
  tree.value = toIntermediateTree(text);

  console.log(tree.value);
}, { immediate: true });


</script>
