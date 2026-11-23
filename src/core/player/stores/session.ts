import type { PMLNode } from "@/core/PMLNode.ts";
import { defineStore } from "pinia";

export const usePlayerSessionStore = defineStore('player/session', {
    state: () => {
        return {
            activeQuizzes: new Set<PMLNode<'Quiz'>>(),
        }
    }
});