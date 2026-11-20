import { defineStore } from "pinia";
import { ref } from "vue";

export const usePageStore = defineStore('page', {
    state: () => {
        const makeState = () => ({
            questions: {} as Record<string, string | null>,
            questionsSubmit() { this.questionsSubmitted = true; },
            questionsSubmitted: false as boolean,
        });

        const state = ref(makeState());
        (window as any).state = state;

        return {
            state,
            renew() {
                const p = state.value;
                state.value = makeState();
                return p;
            }
        }
    }
});