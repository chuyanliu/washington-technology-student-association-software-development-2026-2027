import type { PMLNode } from "@/core/PMLNode.ts";
import { defineStore } from "pinia";

export const usePlayerSessionStore = defineStore('player/session', {
    state: () => {
        return {
            /** the set keeping track of all Quiz PML Nodes visible on screen. mutated BY PMLQuizNode */
            activeQuizzes: new Set<PMLNode<'Quiz'>>(),
        }
    }
});