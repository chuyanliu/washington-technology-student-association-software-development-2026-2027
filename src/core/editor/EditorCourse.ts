import { v4 } from "uuid";
import { ref, type Ref } from "vue";
import type { CMLNode } from "../CMLNode.ts";
import { SerializedFrameTag } from "../player/PMLNodeRenderer.ts";
import { useUserStore } from "../stores/user.ts";
import { stringifyIntermediate } from "../utils/intermediateNode.ts";
import { parseCMLText } from "../utils/parseCMLText.ts";

/** generic base class for editor course components */
abstract class EditorNamedItem {
    /** the uuid associated with this node */
    private id: string;
    /** the name associated with this node. used by `v-model`s */
    public name: string;

    constructor(id: string, name: string) {
        this.id = id;
        this.name = name;
    }

    /** setter for `this.id` */
    getId() {
        return this.id;
    }
    /** getter for `this.id` */
    setId(value: string) {
        this.id = value;
    }
}

export enum EditorLessonPageFrameType {
    Null,
    Node,
    Text
}

// a tracker variable for the internalId of EditorLessonPageFrame
let editorLessonPageFrameCount = 0;

/** a class representing a single frame in a page */
export class EditorLessonPageFrame {
    /** a counter that is used by `:key` */
    public internalId: number;
    /** the raw content of the frame which is attached to a `v-model` */
    public data: Ref<string>;
    /** the `EditorLessonPageFrameType` of this frame */
    private type: EditorLessonPageFrameType;

    constructor(type: EditorLessonPageFrameType, content: string) {
        this.internalId = editorLessonPageFrameCount++;
        this.data = ref(content);
        this.type = type;
    }

    /** getter for `this.type` */
    getType() {
        return this.type;
    }
}

/** a class representing a single page in a lesson */
export class EditorLessonPage extends EditorNamedItem {
    /** an array of frames that this page has. used by `v-model` */
    public frames: EditorLessonPageFrame[];

    constructor(id: string, name: string) {
        super(id, name);
        this.frames = [];
    }

    /** 
     * parses the data in a given `CMLNode` page node into this `EditorLessonPage` instance
     * @returns the frames that were added to this page
     */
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
        return this.frames;
    }

    /** 
     * adds a new frame to this page with default settings
     * @returns the added frame, or `null` if unsuccessful
     */
    addFrame(type: EditorLessonPageFrameType) {
        let result: EditorLessonPageFrame | null = null;
        switch (type) {
            case EditorLessonPageFrameType.Node:
                this.frames.push(result = new EditorLessonPageFrame(EditorLessonPageFrameType.Node, stringifyIntermediate({ tag: 'Quiz', attributes: { id: v4() } })));
                break;
            case EditorLessonPageFrameType.Text:
                this.frames.push(result = new EditorLessonPageFrame(EditorLessonPageFrameType.Text, ''));
                break;
        }
        return result;
    }

    /** 
     * deletes a given frame from this page
     * @returns the success state
     */
    deleteFrame(frame: EditorLessonPageFrame) {
        const index = this.frames.indexOf(frame);
        if (index > -1) {
            this.frames.splice(index, 1);
            return true;
        }
        return false;
    }

    /** 
     * requests the serialized xml content from the entire page by joining the content of each frame
     * @returns the page's serialized xml content
     */
    requestContent() {
        const content = [];
        for (const frame of this.frames) {
            // since frame.data is a ref, getting .data.value if the frame itself is ref-wrapped will result in undefined
            // to be safe in the case this class is non-reactive, try both just in case
            const value = frame.data.value ?? frame.data as any;

            content.push(stringifyIntermediate(
                frame.getType() === EditorLessonPageFrameType.Node ?
                    // node frames have their contents directly inserted
                    {
                        tag: SerializedFrameTag.NodeFrame,
                        innerHTML: value,
                    } :
                    // text frames have their contents reserialized for XML-ready formatting
                    {
                        tag: SerializedFrameTag.TextFrame,
                        reserializeWithXMLCompatibility: value
                    }
            ));
        }

        // return the union of all content frames
        return content.join('');
    }
}

/** a class representing a single lesson in a course */
export class EditorLesson extends EditorNamedItem {
    /** an array of pages this lesson has. used by `v-model` */
    public pages: EditorLessonPage[];

    constructor(id: string, name: string, pages: EditorLessonPage[] = []) {
        super(id, name);
        this.pages = pages;
    }

    /** 
     * adds a new page to this lesson with default settings
     * @returns the page that was created
     */
    addPage() {
        // create the page instance with a fresh uuid and a readable name
        const page = new EditorLessonPage(v4(), decideNextName('New Page', this.pages));

        // push the page to the pages list
        this.pages.push(page);

        // return the page to be used if desired
        return page;
    }
}

/** a class representing a single course in the editor */
export class EditorCourse extends EditorNamedItem {
    /** the description of this course */
    public description: string;
    /** the uuid of the author of this course */
    public authorId: string;
    /** the list of lessons in this course */
    public lessons: EditorLesson[];

    constructor() {
        super(v4(), 'Untitled Course');
        this.description = '';
        this.authorId = useUserStore().user?.id ?? 'unknown';
        this.lessons = [];
    }

    /** 
     * parses a raw xml string representing the course `CMLNode` into this `EditorCourse` instance
     * @returns the success state
     */
    parse(xml: string) {
        // trigger the safe CML parser
        const parsed = parseCMLText(xml);

        // extract result and errors
        const parsedResult = parsed.result;
        if (!parsedResult || parsed.errors.length) {
            // prevent the parser from continuing if it returns an error
            console.error('unable to parse lesson', parsed.errors);

            // return success state
            return false;
        }

        // set all the props from the parsed course `CMLNode`
        this.setId(parsedResult.courseNode.attributes.id);
        this.name = parsedResult.courseNode.attributes.name;
        this.description = parsedResult.courseNode.attributes.description;
        this.authorId = parsedResult.courseNode.attributes.authorId;

        // loop through all lesson nodes
        for (const lessonNode of parsedResult.lessonNodes) {
            const pages = parsedResult.lessonNodeToPages.get(lessonNode);

            // ensure that the lesson's pages exist
            if (!pages || pages.length === 0) continue;

            // create the EditorLesson with the parsed lesson CMLNode attributes
            const lesson = new EditorLesson(
                lessonNode.attributes.id,
                lessonNode.attributes.name,
                pages.map(p => {
                    // create the EditorLessonPage with the page CMLNode attributes
                    const page = new EditorLessonPage(p.attributes.id, p.attributes.name);

                    // read the data from the page CMLNode
                    page.read(p);

                    // append the new EditorLessonPage to the list
                    return page;
                })
            );

            // append the new EditorLesson to the course
            this.lessons.push(lesson);
        }
        return true;
    }

    /** 
     * adds a new lesson to this course with default settings
     * @returns the lesson that was added
     */
    addLesson() {
        const lesson = new EditorLesson(v4(), decideNextName('New Lesson', this.lessons), []);
        this.lessons.push(lesson);
        return lesson;
    }

    /**
     * adds a new page to a given lesson with default settings
     * @returns the page that was added
     */
    addPage(lesson: EditorLesson) {
        return lesson.addPage();
    }

    /**
     * deletes a given lesson from this course
     * @returns the success state
     */
    deleteLesson(lesson: EditorLesson) {
        const index = this.lessons.indexOf(lesson);
        if (index > -1) {
            this.lessons.splice(index, 1);
            return true;
        }
        return false;
    }

    /**
     * deletes a given page from a given lesson
     * @returns the success state
     */
    deletePage(lesson: EditorLesson, page: EditorLessonPage) {
        const index = lesson.pages.indexOf(page);
        if (index > -1) {
            lesson.pages.splice(index, 1);
            return true;
        }
        return false;
    }

    /**
     * requests the serialized xml of this lesson by constructing and stringifying an intermediate tree
     * @returns the serialized xml representing this course
     */
    requestSerialize() {
        // construct the intermediate tree for the course
        // ensures that attributes are ordered consistently
        // only required children/attributes are appended, extra children/attributes are ignored
        return stringifyIntermediate({
            tag: 'Course',
            attributes: {
                id: this.getId(),
                name: this.name,
                description: this.description,
                authorId: this.authorId
            },
            // the children of Course should only contain Lessons
            children: this.lessons.map(lesson => ({
                tag: 'Lesson',
                attributes: {
                    id: lesson.getId(),
                    name: lesson.name,
                },
                // the children of Lesson should only contain Pages
                children: lesson.pages.map(page => ({
                    tag: 'Page',
                    attributes: {
                        id: page.getId(),
                        name: page.name,
                    },
                    // page contents are requested from the page instance
                    innerHTML: page.requestContent()
                })) as Parameters<typeof stringifyIntermediate>[0][]
            })) as Parameters<typeof stringifyIntermediate>[0][]
        })
    }
}

/**
 * a helper function which decides the next unique name when given a stem
 * @returns the next unique name
 */
function decideNextName(stem: string, array: EditorNamedItem[]) {
    /** @returns a name with an appended identifier */
    const nameWith = (id: number) => id === 0 ? stem : `${stem} (${id})`;

    // loop through names until a valid one is found
    let index: number = 0, potentialName: string | null = null;
    while (!potentialName || array.find(e => e.name === potentialName)) {
        potentialName = nameWith(index);
        index++;
    }

    // return the stored valid name
    return potentialName;
}