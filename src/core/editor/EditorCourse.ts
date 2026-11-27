import { v4 } from "uuid";
import { ref, type Ref } from "vue";
import type { CMLNode } from "../CMLNode.ts";
import { useUserStore } from "../stores/user.ts";
import { stringifyIntermediate } from "../utils/intermediateNode.ts";
import { parseCMLText } from "../utils/parseCMLText.ts";
import { usePopupStore } from "../popup/stores/popup.ts";
import { SerializedFrameTag } from "../player/PMLNodeRenderer.ts";

class EditorNamedItem {
    private id: string;
    public name: string;
    constructor(id: string, name: string) {
        this.id = id;
        this.name = name;
    }
    getId() {
        return this.id;
    }
    setId(value: string) {
        this.id = value;
    }
}

export enum EditorLessonPageFrameType {
    Null,
    Node,
    Text
}


let editorLessonPageFrameCount = 0;
export class EditorLessonPageFrame {
    public internalId: number;
    public data: Ref<string, string>;
    private type: EditorLessonPageFrameType;
    constructor(type: EditorLessonPageFrameType, content: string) {
        this.internalId = editorLessonPageFrameCount++;
        this.data = ref(content);
        this.type = type;
    }
    getType() {
        return this.type;
    }
}
export class EditorLessonPage extends EditorNamedItem {
    public frames: EditorLessonPageFrame[];
    constructor(id: string, name: string) {
        super(id, name);
        this.frames = [];
    }
    read(root: CMLNode<'Page'>) {
        this.frames = [];
        for (const child of root.getRawNode().children) {
            let type: EditorLessonPageFrameType = EditorLessonPageFrameType.Null;
            if (child.tagName === SerializedFrameTag.NodeFrame) {
                type = EditorLessonPageFrameType.Node;
            } else if (child.tagName === SerializedFrameTag.TextFrame) {
                type = EditorLessonPageFrameType.Text;
            }
            if (type !== EditorLessonPageFrameType.Null) {
                this.frames.push(new EditorLessonPageFrame(type, child.innerHTML));
            }
        }
    }
    addFrame(type: EditorLessonPageFrameType) {
        switch (type) {
            case EditorLessonPageFrameType.Node:
                this.frames.push(new EditorLessonPageFrame(EditorLessonPageFrameType.Node, stringifyIntermediate({ tag: 'Quiz', attributes: { id: v4() } })));
                break;
            case EditorLessonPageFrameType.Text:
                this.frames.push(new EditorLessonPageFrame(EditorLessonPageFrameType.Text, ''));
                break;
        }
    }
    async deleteFrame(frame: EditorLessonPageFrame) {
        if (!await usePopupStore().confirmDanger(`Are you sure you want to delete Frame@${frame.internalId} (Type:${frame.getType()})? You CANNOT undo this action!`)) return false;

        const index = this.frames.indexOf(frame);
        if (index > -1) {
            this.frames.splice(index, 1);
        }
    }
    requestContent() {
        const content = [];
        for (const frame of this.frames) {
            // since frame.data is a ref, calling .data.value if the frame itself is ref-wrapped will result in undefined 
            const value = frame.data.value ?? frame.data as any;

            content.push(stringifyIntermediate(frame.getType() === EditorLessonPageFrameType.Node ? {
                tag: SerializedFrameTag.NodeFrame,
                innerHTML: value,
            } : {
                tag: SerializedFrameTag.TextFrame,
                copyChildrenFromHTML: value
            }));
        }
        return content.join('');
    }
}

export class EditorLesson extends EditorNamedItem {
    public pages: EditorLessonPage[];
    constructor(id: string, name: string, pages: EditorLessonPage[] = []) {
        super(id, name);
        this.pages = pages;
    }
    newPage() {
        const page = new EditorLessonPage(v4(), decideNextName('New Page', this.pages));
        this.pages.push(page);
        return page;
    }
}

export class EditorCourse extends EditorNamedItem {
    public description: string;
    public authorId: string;
    public lessons: EditorLesson[];
    constructor() {
        super(v4(), 'Untitled Course');
        this.description = '';
        this.authorId = useUserStore().user?.id ?? 'unknown';
        this.lessons = [];
    }
    parse(xml: string) {
        const parsed = parseCMLText(xml);

        const parsedResult = parsed.result;
        if (!parsedResult || parsed.errors.length) {
            console.error('unable to parse lesson', parsed.errors);
            return false;
        }

        this.setId(parsedResult.courseNode.attributes.id);
        this.name = parsedResult.courseNode.attributes.name;
        this.description = parsedResult.courseNode.attributes.description;
        this.authorId = parsedResult.courseNode.attributes.authorId;

        for (const lessonNode of parsedResult.lessonNodes) {
            const pages = parsedResult.lessonNodeToPages.get(lessonNode);
            if (!pages) continue;

            const lesson = new EditorLesson(
                lessonNode.attributes.id,
                lessonNode.attributes.name,
                pages.map(p => {
                    const page = new EditorLessonPage(p.attributes.id, p.attributes.name);
                    page.read(p);
                    return page;
                })
            );
            this.lessons.push(lesson);
        }
        return true;
    }
    newLesson() {
        const lesson = new EditorLesson(v4(), decideNextName('New Lesson', this.lessons), []);
        this.lessons.push(lesson);
        return lesson;
    }
    newPage(lesson: EditorLesson) {
        return lesson.newPage();
    }
    async deleteLesson(lesson: EditorLesson): Promise<boolean> {
        if (!await usePopupStore().confirmDanger(`Are you sure you want to delete "${lesson.name}"? You CANNOT undo this action!`)) return false;

        const index = this.lessons.indexOf(lesson);
        if (index > -1) {
            this.lessons.splice(index, 1);
        }
        return true;
    }
    async deletePage(lesson: EditorLesson, page: EditorLessonPage): Promise<boolean> {
        if (!await usePopupStore().confirmDanger(`Are you sure you want to delete "${page.name}" on lesson "${lesson.name}"? You CANNOT undo this action!`)) return false;

        const index = lesson.pages.indexOf(page);
        if (index > -1) {
            lesson.pages.splice(index, 1);
        }
        return true;
    }
    requestSerialize() {
        return stringifyIntermediate({
            tag: 'Course',
            attributes: {
                id: this.getId(),
                name: this.name,
                description: this.description,
                authorId: this.authorId
            },
            children: this.lessons.map(lesson => ({
                tag: 'Lesson',
                attributes: {
                    id: lesson.getId(),
                    name: lesson.name,
                },
                children: lesson.pages.map(page => ({
                    tag: 'Page',
                    attributes: {
                        id: page.getId(),
                        name: page.name,
                    },
                    innerHTML: page.requestContent()
                })) as Parameters<typeof stringifyIntermediate>[0][]
            })) as Parameters<typeof stringifyIntermediate>[0][]
        })
    }
}

function decideNextName(stem: string, array: EditorNamedItem[]) {
    const nameWith = (id: number) => id === 0 ? stem : `${stem} (${id})`;
    let index: number = 0, potentialName: string | null = null;
    while (!potentialName || array.find(e => e.name === potentialName)) {
        potentialName = nameWith(index);
        index++;
    }
    return potentialName;
}