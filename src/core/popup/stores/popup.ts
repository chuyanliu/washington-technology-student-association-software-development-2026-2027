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
    // persistent global popups array
    const popups = ref<Pop<any>[]>([]);

    // init index
    let index = 0;

    /** 
     * creates a popup with the given arguments
     * @returns a Promise that resolves when the user exits the popup
     */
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

    /** 
     * closes a given popup by an object following the Pop interface
     * with the option to make the promise resolve with a value 
     */
    function closePop(pop: Pop<any>, result?: any) {
        const index = popups.value.findIndex(p => p.id === pop.id);

        if (index > -1) {
            popups.value.splice(index, 1);
            pop.resolve(result);
        }
    }

    /** 
     * creates a confirmation popup like window.confirm()
     * @returns success value that resolves when any button is pressed 
     */
    async function confirm(message: string, title = 'Confirm', dismissable = true) {
        return await openPop(PopType.Confirm, dismissable, false, title, message);
    }

    /** 
     * creates a confirmation popup like window.confirm() BUT the confirm button is red
     * @returns success value that resolves when any button is pressed 
     */
    async function confirmDanger(message: string, title = 'Confirm', dismissable = true) {
        return await openPop(PopType.ConfirmDanger, dismissable, false, title, message);
    }

    /**
     * creates an input popup like window.prompt()
     * @retruns the value the user typed into the text box when any button is pressed
     */
    async function prompt(message: string, title = 'Prompt', defaultValue: string, dismissable = true) {
        return await openPop(PopType.Prompt, defaultValue, dismissable, title, message);
    }

    /**
     * creates an alert popup like window.alert()
     * @returns nothing which resolves when the dismissal button is pressed
     */
    async function alert(message: string, title = 'Alert', dismissable = true) {
        return await openPop(PopType.Alert, void (0), dismissable, title, message);
    }

    /**
     * a custom component wrapper popup
     * @returns anything that is passed through the `@close` emit on the component
     */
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
