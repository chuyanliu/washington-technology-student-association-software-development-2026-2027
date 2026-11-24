<template>
    <v-app-bar>
        <v-app-bar-title>
            <div class="flex flex-row w-full">
                <div class="flex items-center flex-1">CURIO APP</div>
                <div class="flex flex-row gap-2">
                    <template v-if="userStore.isLoggedIn()">
                        <v-btn class="right-3" variant="tonal" icon="mdi-plus" @click="clickNewCourse"></v-btn>
                        <v-btn class="right-3" variant="tonal" icon="mdi-account" @click="clickUserSelf"></v-btn>
                    </template>
                    <template v-else>
                        <v-btn class="right-3" variant="tonal" @click="clickLogin">Log In</v-btn>
                    </template>
                </div>
            </div>
        </v-app-bar-title>
    </v-app-bar>
    <slot></slot>
</template>

<script setup lang="ts">
import { usePopupStore } from '@/core/popup/stores/popup.ts';
import UserView from './UserView.vue';
import { useUserStore } from '@/core/stores/user.ts';
import LoginView from './LoginView.vue';
import router from '@/router/index.ts';

const userStore = useUserStore();
const popupStore = usePopupStore();

function clickUserSelf() {
    popupStore.showComponent(UserView, 'User View', { uuid: userStore.user?.id });
}
function clickNewCourse() {
    router.push('/editor');
}
function clickLogin() {
    popupStore.showComponent(LoginView, 'Log In');
}
</script>