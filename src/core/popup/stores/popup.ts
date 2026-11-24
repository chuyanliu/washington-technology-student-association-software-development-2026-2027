import { defineStore } from 'pinia';
import { markRaw, ref, type Component } from 'vue';

export enum PopType {
    Confirm,
    ConfirmDanger,
    Prompt,
    Alert,
    Component,
}

type PopTypeToReturnType = {
    [PopType.Confirm]: boolean;
    [PopType.ConfirmDanger]: boolean;
    [PopType.Prompt]: string;
    [PopType.Alert]: void;
    [PopType.Component]: any;
}

type Pop<T extends PopType> = {
    id: number;
    type: T;
    title?: string;
    message?: string | Component;
    resolve: (data: PopTypeToReturnType[T]) => void;
    componentProps?: Record<string, any>;
    defaultValue: PopTypeToReturnType[T];
    dismissable: boolean;
}

export const usePopupStore = defineStore('popup/popup', () => {
    const popups = ref<Pop<any>[]>([]);
    let index = 0;

    function openPop<T extends PopType>(
        type: T,
        defaultValue: PopTypeToReturnType[T],
        dismissable: boolean,
        title?: string,
        message?: string | Component,
        componentProps?: Record<string, any>
    ): Promise<PopTypeToReturnType[T]> {
        return new Promise<any>((resolve) => {
            popups.value.push({
                id: index++,
                type: type,
                defaultValue: defaultValue,
                dismissable: dismissable,
                title: title,
                message: message,
                componentProps,
                resolve: resolve,
            });
        });
    }

    function closePop(pop: Pop<any>, result?: any) {
        const index = popups.value.findIndex(p => p.id === pop.id);

        if (index > -1) {
            popups.value.splice(index, 1);
            pop.resolve(result);
        }
    }

    async function confirm(message: string, title = 'Confirm', dismissable = true) {
        return await openPop(PopType.Confirm, dismissable, false, title, message);
    }

    async function confirmDanger(message: string, title = 'Confirm', dismissable = true) {
        return await openPop(PopType.ConfirmDanger, dismissable, false, title, message);
    }

    async function prompt(message: string, title = 'Prompt', defaultValue: string, dismissable = true) {
        return await openPop(PopType.Prompt, defaultValue, dismissable, title, message);
    }

    async function alert(message: string, title = 'Alert', dismissable = true) {
        return await openPop(PopType.Alert, void (0), dismissable, title, message);
    }

    async function showComponent(component: Component, title: string | null = 'Custom Component', props?: Record<string, any>, dismissable = true) {
        return await openPop(PopType.Component, null, dismissable, title ?? undefined, markRaw(component), props);
    }

    return {
        popups,

        openPop,
        closePop,
        confirm,
        confirmDanger,
        prompt,
        alert,
        showComponent,
    };
});
