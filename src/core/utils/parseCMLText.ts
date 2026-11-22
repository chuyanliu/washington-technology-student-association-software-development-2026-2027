import { CMLNode } from "../CMLNode.ts";
import { encapsulateZod } from "./encapsulateZod.ts";

export class UGCError extends Error { };

export type ParsedCMLData = {
    courseNode: CMLNode<'Course'>;
    lessonNodes: CMLNode<'Lesson'>[];
    lessonNodeToPages: Map<CMLNode<'Lesson'>, CMLNode<'Page'>[]>;
}

const parser = new DOMParser();
export function parseCMLText(text: string): ReturnType<typeof encapsulateZod<() => ParsedCMLData | null>> {
    return encapsulateZod(() => {
        const value = {} as ParsedCMLData;
        const doc = parser.parseFromString(text, 'text/xml');
        if (doc.getElementsByTagName('script').length > 0) {
            throw new UGCError('script not allowed');
        }

        if (doc.getElementsByName('parsererror').length > 0) throw new UGCError('XML parser error');
        if (doc.documentElement.tagName !== 'Course') throw new UGCError('Document root must be <Course> node');

        if (!doc.documentElement) throw new UGCError('Unable to find document root');

        value.courseNode = new CMLNode('Course', doc.documentElement);
        value.lessonNodes = [];
        value.lessonNodeToPages = new Map();
        for (const lessonRaw of doc.documentElement.children) {
            const lesson = new CMLNode('Lesson', lessonRaw);
            value.lessonNodes.push(lesson);

            const pages: CMLNode<'Page'>[] = [];
            for (const page of lessonRaw.children) {
                pages.push(new CMLNode('Page', page));
            }
            value.lessonNodeToPages.set(lesson, pages);
        }
        return value;
    });
}