import type { AutumnNoteEditorProps } from "autumnnote-vue";
import {
    paragraphStyleBtn, foreColorBtn, backColorBtn,
    boldBtn, italicBtn, underlineBtn, removeFormatBtn,
    alignLeftBtn, alignCenterBtn, alignRightBtn, alignJustifyBtn,
    indentBtn, outdentBtn,
    ulBtn, olBtn, linkBtn,
    undoBtn, redoBtn,
} from 'autumnnote';
import { usePopupStore } from "../popup/stores/popup.ts";

// ===================== Define reusable values for AutumnNote configuration =====================

const MAX_IMG_SIZE = 5 * 1024 * 1024;

export const uploadImgBtn = {
    name: 'uploadImg',
    icon: 'image',
    tooltip: 'Upload Image',
    action(context: any) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/png,image/jpeg,image/gif,image/webp';

        // when the user selects a file, read it
        input.onchange = () => {
            const file = input.files?.[0];
            if (!file) return;

            // check if the file size is too large
            if (file.size > MAX_IMG_SIZE) {
                usePopupStore().alert('Exceeds maximum file size 5 MB');
                return;
            }

            // otherwise read as base64 using browser api and insert
            const reader = new FileReader();
            reader.onload = () => {
                context.invoke('editor.insertImage', reader.result, file.name);
            }

            reader.readAsDataURL(file);
        }

        input.click();
    }
}

// icons must be redefined. Copied from AutumnNote Github repository since they are never exposed AND context menu icons are not identied by names
const ICONS = {
    bold: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>`,
    italic: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>`,
    underline: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>`,
    link: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    image: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,

    copyFormat: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    pasteFormat: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>`,
    removeFormat: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>`,
};

// context menu default items copied from AutumnNote since they are never exposed.
const contextMenuDefaultItems: NonNullable<NonNullable<AutumnNoteEditorProps['options']>['contextMenu']>['items'] = [
    { name: 'bold', label: 'Bold', icon: ICONS.bold, action: (ctx) => ctx.invoke('editor.bold') },
    { name: 'italic', label: 'Italic', icon: ICONS.italic, action: (ctx) => ctx.invoke('editor.italic') },
    { name: 'underline', label: 'Underline', icon: ICONS.underline, action: (ctx) => ctx.invoke('editor.underline') },
    { separator: true },
    { name: 'copyFormat', label: 'Copy Format', icon: ICONS.copyFormat, action: (ctx) => ctx.invoke('contextMenu.copyFormat') },
    { name: 'pasteFormat', label: 'Paste Format', icon: ICONS.pasteFormat, action: (ctx) => ctx.invoke('contextMenu.pasteFormat'), disabled: (ctx) => !ctx.invoke('contextMenu.hasCopiedFormat') },
    { name: 'removeFormat', label: 'Remove Format', icon: ICONS.removeFormat, action: (ctx) => ctx.invoke('contextMenu.removeFormat') },
    { separator: true },
    { name: 'link', label: 'Insert Link', icon: ICONS.link, action: (ctx) => ctx.invoke('linkDialog.show') },
    { name: 'image', label: 'Insert Image', icon: ICONS.image, action: (ctx) => uploadImgBtn.action(ctx) },
];

export const autumnNoteOptions: AutumnNoteEditorProps['options'] = {
    theme: 'auto',
    toolbar: [
        [paragraphStyleBtn, foreColorBtn, backColorBtn],
        [boldBtn, italicBtn, underlineBtn, removeFormatBtn],
        [alignLeftBtn, alignCenterBtn, alignRightBtn, alignJustifyBtn],
        [indentBtn, outdentBtn],
        [ulBtn, olBtn],
        [linkBtn, uploadImgBtn],
        [undoBtn, redoBtn],
    ],
    contextMenu: { items: contextMenuDefaultItems },
    codeHighlight: false,
    bubbleToolbar: false,
    maxImageSize: MAX_IMG_SIZE
}

export const autumnNoteMinOptions: AutumnNoteEditorProps['options'] = {
    theme: 'auto',
    toolbar: [],
    contextMenu: { items: contextMenuDefaultItems },
    bubbleToolbarItems: ['bold', 'italic', 'underline', 'strikethrough', 'link', 'foreColor', 'hiliteColor', 'removeFormat', 'inlineCode'],
    codeHighlight: false,
    bubbleToolbar: true,
    maxImageSize: MAX_IMG_SIZE,
    height: undefined,
    minHeight: undefined,
    onInit(context) {
        context.layoutInfo.toolbar?.remove?.();
        context.layoutInfo.statusbar?.remove?.();
    },
}

// ===================== Ensure that AutumnNote does not clutter the document body with invisible elements =====================

// retain node references across hmr using classes
const AN_MATCHED_MODIFIED = 'an-matched-modified';
// set of all applied nodes (not retained over hmr)
const appliedAutumnNodes = new Set<Node>();

/** applies various changes to a node created by AutumnNote */
function applyAutumnNoteNodeManager(node: HTMLElement) {
    function update(value: string) {
        if (value === 'none') {
            node.remove();
        } else {
            document.body.appendChild(node);
        }
    }
    Object.defineProperty(node.style, 'display', {
        set(value) {
            if (node.style.getPropertyValue('display') === value) return;

            update(value);
            return node.style.setProperty('display', value);
        },
        get() {
            return node.style.getPropertyValue('display');
        }
    });

    // apply initial display callback
    update(getComputedStyle(node).display);

    // store applied state    
    appliedAutumnNodes.add(node);
    node.classList.add(AN_MATCHED_MODIFIED);
}

const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
            if (node instanceof HTMLElement) {
                // make sure it is a node from AutumnNote
                if (!node.className.startsWith('an-')) continue;

                // ensure that the node is not yet applied
                if (!appliedAutumnNodes.has(node) && !node.classList.contains(AN_MATCHED_MODIFIED)) {
                    applyAutumnNoteNodeManager(node);

                    // REMOVE BROKEN ITEMS FROM IMAGE TOOLTIP
                    if (node.classList.contains('an-image-tooltip')) {
                        for (let i = 0; i < 5; i++) {
                            node.children[1].remove();
                        }
                    }
                }
            }
        }
    }
});
observer.observe(document.body, { attributes: false, subtree: false, childList: true })