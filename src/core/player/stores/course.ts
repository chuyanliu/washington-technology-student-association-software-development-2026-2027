import { usePopupStore } from '@/core/popup/stores/popup.ts';
import LZString from 'lz-string';
import { defineStore } from "pinia";
import { ref, watch } from "vue";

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

/** returns the key used for local storage regarding the given quiz id */
function getKey(quizId: string) {
    return `@courseSave-${quizId}`;
}

// in development, we want to see the raw data in the local storage with devtools
// in production, we want the data to be as small as possible using LZString
const COMPRESS = !import.meta.env.DEV;

export const usePlayerCourseStore = defineStore('player/course', () => {
    /** keeps track of the active course */
    const courseId = ref<string>();

    /** setting this value to true allows for an unwatched and unsaved change to course data */
    const bypassRealDataWatcher = ref<boolean>(false);

    const realData = ref<CourseData>(defaultData());
    const previewData = ref<CourseData>(defaultData());
    const isPreviewing = ref<boolean>(false);

    /** loads the localStorage course data into the store by the given course id */
    function load(id: string) {
        // store a copy of the active course id
        courseId.value = id;

        bypassRealDataWatcher.value = true;
        try {
            const saved = localStorage.getItem(getKey(id));
            realData.value = saved ? { ...defaultData(), ...JSON.parse(COMPRESS ? LZString.decompressFromUTF16(saved) : saved) } : defaultData();
        } catch (e) {
            console.error('error while loading course data', e);
        }
    }

    /** saves the course data into localStorage by the given course id */
    function save(id: string) {
        // do not save editor previewing state
        if (isPreviewing.value) return;

        console.warn('saving', id);

        try {
        const stringified = JSON.stringify(realData.value, null, 0);
        localStorage.setItem(getKey(id), COMPRESS ? LZString.compressToUTF16(stringified) : stringified);
        } catch (e) {
            usePopupStore().alert('Error while saving course data. Please check console.')
        }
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

        /** this function should only be called once at the start of the app */
        load,
        /** this function is internally called by the watcher but can also be called outside for assurance */
        save,

        /** @returns the quiz submission time by a given quiz id, or zero */
        quizSubmitTime(quizId: string) {
            return (this.getData().quizSubmit[quizId] as (number | undefined)) ?? 0;
        },
        /** saves the quiz submission time and score achieved by the user */
        submitQuiz(quizId: string, percent: number) {
            const data = this.getData();

            // submit the quiz by setting the submission timestamp to now
            data.quizSubmit[quizId] = Date.now();

            // set the quiz accuracy percent
            data.quizPercent[quizId] = percent;
        },

        /** turns on the preview mode; no data is saved */
        enablePreview() {
            // set preview mode to true and reset temporary data
            isPreviewing.value = true;
            previewData.value = defaultData();
        },
        /** turns off the preview mode; data is saved */
        disablePreview() {
            // toggle back to normal save data
            isPreviewing.value = false;
        },
    }
});