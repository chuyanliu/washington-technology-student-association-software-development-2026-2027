import { defineStore } from "pinia";
import { ref, watch } from "vue";

type CourseData = {
    version: 1,
    cursor?: { lesson: string, page: string };
    quizSubmit: Record<string, number>;
    quizData: Record<string, string | null>;
    quizSeed: Record<string, number>;
}

/** returns a clean copy of default data */
function defaultData(): CourseData {
    return {
        version: 1,
        cursor: undefined,
        quizSubmit: {},
        quizData: {},
        quizSeed: {}
    }
}

/** returns the key used for local storage regarding the active quiz */
function getKey(key: string) {
    return `@courseSave-${key}`;
}

export const usePlayerCourseStore = defineStore('player/course', {
    state: () => {
        const courseId = ref<string>();

        const realData = ref<CourseData>(defaultData());
        const previewData = ref<CourseData>(defaultData());
        const isPreviewing = ref<boolean>(false);

        function load(id: string) {
            // store a copy of the active course id
            courseId.value = id;

            const saved = localStorage.getItem(getKey(id));
            realData.value = saved ? { ...defaultData(), ...JSON.parse(saved) } : defaultData();
        }

        function save(id: string) {
            // do not save editor previewing state
            if (isPreviewing.value) return;

            localStorage.setItem(getKey(id), JSON.stringify(realData.value, null, 0));
        }

        watch(() => realData.value, () => {
            // only if the course id is valid, then we save the data
            if (courseId.value) {
                save(courseId.value);
            }
        }, { deep: true });

        return {
            courseId,

            isPreviewing,
            getData() {
                // use the same entry point to decide whether to use preview data or real data
                return isPreviewing.value ? previewData.value : realData.value;
            },

            load,
            save,

            quizIsSubmitted(qid: string) {
                // the quiz is considered submitted if it has a submission timestamp and is not 0 
                const quizSubmitTime = this.getData().quizSubmit[qid] as (number | undefined);
                return typeof quizSubmitTime === 'number' && (quizSubmitTime > 0);
            },
            submitQuiz(qid: string) {
                // submit the quiz by setting the submission timestamp to now
                return this.getData().quizSubmit[qid] = Date.now();
            },

            enablePreview() {
                // set preview mode to true and reset temporary data
                isPreviewing.value = true;
                previewData.value = defaultData();
            },
            disablePreview() {
                // toggle back to normal save data
                isPreviewing.value = false;
            },
        }
    }
});