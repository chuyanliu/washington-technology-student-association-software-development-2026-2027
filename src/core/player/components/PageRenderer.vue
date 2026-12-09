<template>
    <div class="pageRenderer__wrapper" @click="onClick">
        <template v-if="page && Component">
            <component :is="Component"></component>
        </template>
        <slot name="append"></slot>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CMLNode } from '../../CMLNode';
import { makePMLChildRenderer } from '../PMLNodeRenderer.ts';
import { usePopupStore } from '@/core/popup/stores/popup.ts';

const props = defineProps<{ page?: CMLNode<'Page'> }>();

const popupStore = usePopupStore();

/** creates a computed child renderer using the safe PML node parser */
const Component = computed(() => makePMLChildRenderer(props.page?.getRawNode?.()));

async function onClick(e: PointerEvent) {
    // extract target
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;

    // extract clicked anchor
    const anchor = target.closest('a');
    if (!(anchor instanceof HTMLAnchorElement)) return;

    // stop the browser from opening the link
    e.preventDefault();
    e.stopImmediatePropagation();

    try {
        // parse the url
        const url = new URL(anchor.href);

        // verify by the user
        const confirmed = await popupStore.confirmDanger([
            'Are you sure you want to visit this link?',
            [
                ['Protocol', url.protocol?.replace?.(/\:$/g, '')?.toUpperCase?.()],
                ['Hostname', url.hostname],
                ['Port', url.port],
                ['Pathname', url.pathname],
                ['Query', url.search],
                ['Hash', url.hash],
                ['Username', url.username],
                ['Password', url.password],
            ].reduce((a, b) => b[1] ? `${a}\n${b[0]}: ${b[1]}` : a, '')
        ].join('\n'), 'Leaving CurioApp');

        // if the user confirmed, then open the link safely
        if (confirmed) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    } catch (error) {
        console.error('failed to process external link', error);
    }
}
</script>