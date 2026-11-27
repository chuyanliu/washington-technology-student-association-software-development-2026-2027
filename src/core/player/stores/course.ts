import { defineStore } from "pinia";
import { ref, watch } from "vue";
import LZString from 'lz-string';

type CourseCursor = [lesson: number, page: number];

type CourseData = {
    version: 1,
    cursor?: CourseCursor;
    maxCursor?: CourseCursor;
    quizSubmit: Record<string, number>;
    quizPercent: Record<string, number>;
    quizData: Record<string, string | null>;
    quizSeed: Record<string, number>;
}

/** returns a clean copy of default data */
function defaultData(): CourseData {
    return {
        version: 1,
        cursor: undefined,
        maxCursor: undefined,
        quizSubmit: {},
        quizPercent: {},
        quizData: {},
        quizSeed: {}
    }
}

/** returns the key used for local storage regarding the active quiz */
function getKey(key: string) {
    return `@courseSave-${key}`;
}

const compress = !import.meta.env.DEV;

export const usePlayerCourseStore = defineStore('player/course', {
    state: () => {
        const courseId = ref<string>();

        const bypassRealDataWatcher = ref<boolean>(false);
        const realData = ref<CourseData>(defaultData());
        const previewData = ref<CourseData>(defaultData());
        const isPreviewing = ref<boolean>(false);

        function load(id: string) {
            // store a copy of the active course id
            courseId.value = id;

            bypassRealDataWatcher.value = true;
            try {
                const saved = localStorage.getItem(getKey(id));
                realData.value = saved ? { ...defaultData(), ...JSON.parse(compress ? LZString.decompressFromUTF16(saved) : saved) } : defaultData();
            } catch (e) {
                console.error('error while loading course data', e);
            }
        }

        function save(id: string) {
            // do not save editor previewing state
            if (isPreviewing.value) return;

            console.warn('saving', id);

            const stringified = JSON.stringify(realData.value, null, 0);
            localStorage.setItem(getKey(id), compress ? LZString.compressToUTF16(stringified) : stringified);
        }

        watch(() => realData.value, () => {
            // reset bypass state
            if (bypassRealDataWatcher.value) {
                bypassRealDataWatcher.value = false;
                return;
            };

            // only if the course id is valid, then we save the data
            if (courseId.value) {
                save(courseId.value);
            }
        }, { deep: true, immediate: false });

        return {
            courseId,

            isPreviewing,
            getData() {
                // use the same entry point to decide whether to use preview data or real data
                return isPreviewing.value ? previewData.value : realData.value;
            },

            load,
            save,

            // quizIsSubmitted(qid: string) {
            //     // the quiz is considered submitted if it has a submission timestamp and is not 0 
            //     const quizSubmitTime = this.getData().quizSubmit[qid] as (number | undefined);
            //     return typeof quizSubmitTime === 'number' && (quizSubmitTime > 0);
            // },
            quizSubmitTime(qid: string) {
                return this.getData().quizSubmit[qid] as (number | undefined) ?? 0;
            },
            submitQuiz(qid: string, percent: number) {
                const data = this.getData();

                // submit the quiz by setting the submission timestamp to now
                data.quizSubmit[qid] = Date.now();
                
                // set the quiz accuracy percent
                data.quizPercent[qid] = percent;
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