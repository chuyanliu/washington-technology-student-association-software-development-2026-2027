import { defineStore } from "pinia";
export const usePlayerSessionStore = defineStore('player/session', {
    state: () => {

        return {
            activeQuizzes: 0,
        }
    }
});