import { v4 } from "uuid";
import { parseCMLText } from "../utils/parseCMLText.ts";
import type { CMLNode } from "../CMLNode.ts";

class EditorNamedItem {
    private id: string;
    private name: string;
    constructor(id: string, name: string) {
        this.id = id;
        this.name = name;
    }
    getId() {
        return this.id;
    }
    getName() {
        return this.name;
    }
    setId(value: string) {
        this.id = value;
    }
    setName(value: string) {
        this.name = value;
    }
}

export class EditorLessonPage extends EditorNamedItem {
    private root: CMLNode<'Page'>;
    constructor(id: string, name: string, root: CMLNode<'Page'>) {
        super(id, name);
        this.root = root;
    }
    getRoot() {
        return this.root;
    }
}

export class EditorLesson extends EditorNamedItem {
    private pages: EditorLessonPage[];
    constructor(id: string, name: string, pages: EditorLessonPage[] = []) {
        super(id, name);
        this.pages = pages;
    }
    getPages() {
        return this.pages;
    }
}

export class EditorCourse extends EditorNamedItem {
    private lessons: EditorLesson[];
    constructor() {
        super(v4(), 'Untitled Lesson');
        this.lessons = [];
    }
    parse(xml: string) {
        const parsed = parseCMLText(xml);

        const parsedResult = parsed.result;
        if (!parsedResult || parsed.errors.length) return console.error('unable to parse lesson', parsed.errors);

        this.setId(parsedResult.courseNode.attributes.id);
        this.setName(parsedResult.courseNode.attributes.name);

        for (const lessonNode of parsedResult.lessonNodes) {
            const pages = parsedResult.lessonNodeToPages.get(lessonNode);
            if (!pages) continue;

            const lesson = new EditorLesson(
                lessonNode.attributes.id,
                lessonNode.attributes.name,
                pages.map(p => new EditorLessonPage(p.attributes.id, p.attributes.name, p))
            );
            this.lessons.push(lesson);
        }
    }
    getLessons() {
        return this.lessons;
    }
}