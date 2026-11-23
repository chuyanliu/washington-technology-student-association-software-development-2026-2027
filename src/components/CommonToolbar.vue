<template>
    <v-app-bar>
        <v-app-bar-title>
            <div class="flex flex-row w-full">
                <div class="flex items-center flex-1">CURIO APP</div>
                <template v-if="userStore.isLoggedIn()">
                    <v-btn class="right-3" variant="tonal" icon="mdi-account" @click="clickUserSelf"></v-btn>
                </template>
                <template v-else>
                    <v-btn class="right-3" variant="tonal" @click="clickLogin">Log In</v-btn>
                </template>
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

const userStore = useUserStore();
const popupStore = usePopupStore();

function clickUserSelf() {
    popupStore.showComponent(UserView, 'User View', { uuid: userStore.user?.uuid });
}
function clickLogin() {
    popupStore.showComponent(LoginView, 'Log In');
}
</script>