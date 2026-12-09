import PMLQuizNode from "./components/pml-nodes/PMLQuizNode.vue";

/** Defines all custom Page markup nodes */
export const PMLNodeRendererMap = {
    Quiz: PMLQuizNode
} as const;