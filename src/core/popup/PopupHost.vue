<template>
    <!-- Popups have no outer wrapper -->

    <div v-for="(popup, index) of popupStore.popups"
        @keydown.prevent="(e) => e.key === 'Enter' && (popupStore.closePop(popup, results[popup.id]))"
        class="absolute top-0 left-0 w-screen h-screen"
        :style="{ zIndex: (index + 100000) }">

        <!-- clickable background darken -->
        <div class="absolute top-0 left-0 w-full h-full bg-[color-mix(in_srgb,rgb(var(--v-theme-background))_75%,transparent)] backdrop-blur-sm" @click="popup.dismissable && popupStore.closePop(popup, popup.defaultValue)"></div>

        <!-- show a card as the popup -->
        <v-card class="absolute top-1/2 left-1/2 -translate-1/2 min-w-100 max-w-min w-full">
            <div class="py-1.5 px-1">
                <v-card-title>{{ popup.title }}</v-card-title>

                <v-card-text class="flex flex-col gap-4">
                    <component v-if="popup.type === PopType.Component" :is="popup.message" @close="((data: any) => { popupStore.closePop(popup, data); })" v-bind="popup.componentProps"></component>
                    <div v-else class="whitespace-pre-wrap">{{ popup.message }}</div>
                    <v-text-field v-if="popup.type === PopType.Prompt" v-model="results[popup.id]"></v-text-field>
                </v-card-text>

            </div>

            <!-- the buttons action row -->
            <v-card-actions class="flex flex-row gap-2 bg-[#88888818]" v-if="popup.type !== PopType.Component">

                <!-- right align -->
                <div class="flex-1"></div>

                <!-- button definitions here -->
                <template v-if="popup.type === PopType.Confirm || popup.type === PopType.ConfirmDanger">
                    <v-btn @click="popupStore.closePop(popup, false)" variant="tonal" :color="popup.type === PopType.ConfirmDanger ? 'success' : 'red'">Cancel</v-btn>
                    <v-btn @click="popupStore.closePop(popup, true)" variant="tonal" :color="popup.type === PopType.ConfirmDanger ? 'red' : 'success'">Confirm</v-btn>
                </template>
                <template v-else-if="popup.type === PopType.Prompt">
                    <v-btn @click="popupStore.closePop(popup, results[popup.id])" variant="tonal" color="success">Submit</v-btn>
                </template>
                <template v-else-if="popup.type === PopType.Alert">
                    <v-btn @click="popupStore.closePop(popup)" variant="tonal">Ok</v-btn>
                </template>

            </v-card-actions>
        </v-card>

    </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { PopType, usePopupStore } from './stores/popup.ts';

// get popup store to reference
const popupStore = usePopupStore();

// keeps track of all Prompt popups and their user entered values
const results = reactive<Record<number, string | null>>({});
</script>