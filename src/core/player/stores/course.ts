import { defineStore } from "pinia";
import { ref, watch } from "vue";

type CourseData = {
    cursor?: { lesson: string, page: string };
    quizSubmit: Record<string, boolean>;
    quizData: Record<string, string | null>;
    quizSeed: Record<string, number>;
}

function defaultData(): CourseData {
    return {
        cursor: undefined,
        quizSubmit: {},
        quizData: {},
        quizSeed: {}
    }
}

function getKey(key: string) {
    return `@courseSave-${key}`;
}

export const usePlayerCourseStore = defineStore('player/course', {
    state: () => {
        const data = ref<CourseData>(defaultData());

        function load(courseId: string) {
            const saved = localStorage.getItem(getKey(courseId));
            data.value = saved ? { ...defaultData(), ...JSON.parse(saved) } : defaultData();
        }

        function save(courseId: string) {
            localStorage.setItem(getKey(courseId), JSON.stringify(data.value, null, 0));
        }

        watch(() => data.value, (d) => {
            console.log(d);
        }, { deep: true });

        return {
            data,
            load,
            save,

            quizIsSubmitted(qid: string) {
                return data.value.quizSubmit[qid] ?? false;
            },
            submitQuiz(qid: string) {
                return data.value.quizSubmit[qid] = true;
            }
        }
    }
});