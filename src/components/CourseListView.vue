<template>
    <div class="p-5 gap-5 bg-background" :class="isCompact ? 'flex flex-col' : 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] '">
        <template v-if="courses">
            <template v-if="courses.length > 0">
                <v-card v-if="courses" v-for="course in courses" class="flex flex-col py-1.5 px-1" :density="isCompact ? 'compact' : 'default'">
                    <v-card-title class="text-wrap">{{ course.name }}</v-card-title>
                    <v-card-subtitle v-if="!isCompact" class="cursor-pointer" @click="popupStore.showComponent(UserView, 'User View', { uuid: course.authorId });">by {{ course.authorName }}</v-card-subtitle>
                    <v-card-text class="flex-1">{{ course.description }}</v-card-text>
                    <v-card-actions class="overflow-x-auto">
                        <v-btn variant="tonal" icon="mdi-comment-text-multiple" @click="popupStore.alert('This feature is not available yet. We will add this feature after in-house.')"></v-btn>
                        <div @click="popupStore.alert('This feature is not available yet. We will add this feature after in-house.')">
                            <v-rating density="compact" active-color="yellow" half-increments readonly :model-value="2.5"></v-rating>
                        </div>
                        <div>(50)</div>
                        <div class="flex-1"></div>
                        <v-btn variant="tonal" @click="actionPlayCourse(course)" color="success" icon="mdi-play"></v-btn>
                        <template v-if="course.authorId === userStore.user?.id">
                            <v-btn variant="tonal" @click="actionEditCourse(course)" color="primary" icon="mdi-pencil"></v-btn>
                            <v-btn variant="tonal" @click="actionDeleteCourse(course)" color="red" icon="mdi-trash-can"></v-btn>
                        </template>
                    </v-card-actions>
                </v-card>
                <v-card class="flex flex-row justify-center items-center py-1.5 px-1">That's all the courses...</v-card>
            </template>
            <template v-else>{{ isCompact ? 'Nothing to display.' : 'No courses to load. Try creating one!' }}</template>
        </template>
        <div v-else>Unable to load courses</div>
    </div>
</template>

<script setup lang="ts">
import { Server, type TableCourse } from '@/core/api/Server.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import { useUserStore } from '@/core/stores/user.ts';
import router from '@/router/index.ts';
import UserView from './UserView.vue';

const props = withDefaults(defineProps<{
    isCompact?: boolean,
    courses: TableCourse[] | null
}>(), { isCompact: false });

const emit = defineEmits(['click']);

const popupStore = usePopupStore();
const userStore = useUserStore();

function actionPlayCourse(course: TableCourse) {
    router.push(`/player/${course.id}`);
    emit('click');
}
function actionEditCourse(course: TableCourse) {
    router.push(`/editor/${course.id}`);
    emit('click');
}
async function actionDeleteCourse(course: TableCourse) {
    if (!await popupStore.confirmDanger('Really delete this course? This action is not reversable.', 'Confirm Deletion')) return;

    const response = await Server.deleteCourse(course.id);
    if (response.errors) {
        return popupStore.alert('Unable to delete this course.');
    } else {
        // client side update
        if (props.courses) {
            try {
                const index = props.courses.indexOf(course);
                if (index > -1) {
                    props.courses.splice(index, 1);
                }
            } catch { }
        }

        // show alert
        return popupStore.alert('Successfully deleted this course.');
    }
}
</script>