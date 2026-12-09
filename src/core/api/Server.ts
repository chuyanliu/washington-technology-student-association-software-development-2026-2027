import { Filter } from "bad-words";
import { parseCMLText } from "../utils/parseCMLText.ts";

export enum UserRole {
    Standard,
    Moderator,
    Administrator,
}

export type TableUser = {
    id: string;
    username: string;
    first: string;
    last?: string;
    courses: string[],
    role: UserRole,
}

export type TableCourse = {
    id: string;
    data: string;
    name: string;
    description: string;
    authorId: string;
    authorName?: string;
}

export type Tables = {
    users: TableUser[];
    courses: TableCourse[];
}

const tablesDefault: Tables = {
    users: [
        {
            id: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
            username: 'demoaccount',
            first: 'Demo',
            last: 'Account',
            courses: [],
            role: UserRole.Standard
        },
        {
            id: '16774b45-8948-4421-a6e2-1c9350844f00',
            username: 'mohidlatif',
            first: 'Mohid',
            last: 'Latif',
            courses: [],
            role: UserRole.Standard
        }
    ],
    courses: []
} as const;

/** a small utility to add preloaded courses to the database */
async function addInitialCourses() {
    const usernameToCourseFile = {
        mohid_latif: ['CourseDataSave-1796262070117-Pedigrees.cml']
    };

    for (const [internalIdentifier, courseFiles] of Object.entries(usernameToCourseFile)) {
        for (const courseFile of courseFiles) {

            // fetch data from static frontend
            const result = await fetch(`/courses/${courseFile}`);
            if (!result.ok) {
                console.error(`[addInitialCourses] could not fetch course "${courseFile}" for user @${internalIdentifier}`);
                continue;
            }

            // get text from result
            const text = await result.text();

            // parse using same parser as actual course player
            const parsed = parseCMLText(text);
            const parseResult = parsed.result;
            if (!parseResult) {
                console.error(`[addInitialCourses] could not parse course "${courseFile}" for user @${internalIdentifier}`);
                continue;
            }

            // add to default tables courses
            tablesDefault.courses.push({
                id: parseResult.courseNode.attributes.id,
                data: text,
                name: parseResult.courseNode.attributes.name,
                description: parseResult.courseNode.attributes.description,
                authorId: parseResult.courseNode.attributes.authorId,
            });

            // find the user that the course was made by
            const findUser = tablesDefault.users.find(e => e.id === parseResult.courseNode.attributes.authorId);
            if (!findUser) {
                console.error(`[addInitialCourses] could find user @${internalIdentifier}`);
                continue;
            }

            // add the course to the user's profile
            findUser.courses.push(parseResult.courseNode.attributes.id);
        }
    }
}

const profanity = new Filter();

function processCourse(course?: TableCourse) {
    if (!course) return null;
    const user = Server.data.users.find(e => e.id === course.authorId);
    course.authorName = user ? profanity.clean([user.first, user.last].filter(Boolean).join(' ')) : 'Deleted User';
    return course;
}

/**
 * This `Server` class simulates what a real server class may look
 * like, but it does not provide any real security. All data is
 * stored on the client and all requests are assumed to be allowed.
 * This level of trust should not be exposed to the users in real
 * world scenarios.
 * 
 * For demonstrative purposes only. Changes must be made to the
 * authentication before real deployment.
 */
export class Server {
    static readonly dbName = '@serverData';
    static data: Tables;

    private static readonly dbVersion = 1;
    private static dbPromise: Promise<IDBDatabase> | null = null;
    private static async dbOpen() {
        if (this.dbPromise) return this.dbPromise;

        return this.dbPromise = new Promise((resolve, reject) => {
            const r = indexedDB.open(this.dbName, this.dbVersion);

            r.addEventListener('upgradeneeded', () => {
                const db = r.result;

                for (const key of ['users', 'courses'] as const) {
                    db.createObjectStore(key, { keyPath: 'id' });
                }
            });

            r.addEventListener('success', () => {
                const result = r.result;
                result.onversionchange = () => {
                    this.dbPromise = null;
                    result.close();
                };
                resolve(result);
            });

            r.addEventListener('error', () => {
                this.dbPromise = null;
                reject(r.error);
            });
        });
    }

    /** loads course data from indexedDB. should only be called once at the start of the app */
    static async load() {
        this.data = {} as any;
        for (const store of ['users', 'courses'] as const) {
            const db = await this.dbOpen();

            const result = await new Promise<any[]>((resolve, reject) => {
                const r = db.transaction(store, 'readonly').objectStore(store).getAll();

                r.onsuccess = () => resolve(r.result);
                r.onerror = () => reject(r.error);
            });

            // this.data[store] = result.length > 0 ? result : tablesDefault[store];
            if (result.length > 0) {
                this.data[store] = result;
            } else {
                switch (store) {
                    case 'courses':
                        await addInitialCourses();
                        break;
                }

                // @ts-expect-error
                this.data[store] = tablesDefault[store];
            }
        }
        await this.save();
    }
    private static async save() {
        const db = await this.dbOpen();
        return new Promise<void>((resolve, reject) => {
            const transaction = db.transaction(['users', 'courses'], 'readwrite');

            for (const storeName of ['users', 'courses'] as const) {
                const store = transaction.objectStore(storeName);
                store.clear();
                this.data[storeName].forEach(item => store.put(item));
            }

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });
    }

    private static createServerResponse<T>(data: T | null, errors?: any[]) {
        if (errors && errors.length) {
            return {
                errors: errors
            }
        } else {
            return {
                data: data
            }
        }
    }

    /** checks whether or not the user has the valid permissions to perform this action */
    static authenticate(_requestedUserId?: string | null, _requestedCourseId?: string | null) {
        /**
         * if this were to really be implemented, i would check if the
         * user is an admin OR if the user id matches the requested id
         */
        return true;
    }

    // no permission level

    /** gets a user by the uuid */
    static async getUser(userId: string) {
        return Server.data.users.find((user) => user.id === userId) ?? null;
    }
    /** gets a user's courses by the uuid */
    static async getUserCourses(userId: string) {
        return Server.data.courses.filter((course) => Server.data.users.find((user) => user.id === userId)?.courses?.includes?.(course.id)) ?? null;
    }
    /** gets a course the uuid */
    static async getCourse(courseId: string) {
        return processCourse(Server.data.courses.find((course) => course.id === courseId)) ?? null;
    }
    /** gets all of the courses in the database */
    static async getCourses() {
        return Server.data.courses.map(processCourse).filter(e => e !== null && typeof e === 'object');
    }

    // signed in permission level

    /** edits or creates a course based on an uuid and the xml data */
    static async updateCourse(courseId: string, data: string) {
        if (!this.authenticate(null, courseId)) return this.createServerResponse(false, ['unauthenticated']);

        const parsed = parseCMLText(data);
        if (!parsed.result || parsed.errors.length) return this.createServerResponse(false, parsed.errors);

        const attributes = parsed.result.courseNode.attributes;

        const existingCourse = Server.data.courses.find(course => course.id === courseId);
        if (existingCourse) {
            existingCourse.data = data;
            existingCourse.name = profanity.clean(attributes.name);
            existingCourse.description = profanity.clean(attributes.description.slice(0, 200));
            existingCourse.authorId = profanity.clean(attributes.authorId);
        } else {
            Server.data.courses.push({
                id: courseId,
                data: data,
                name: profanity.clean(attributes.name),
                description: profanity.clean(attributes.description.slice(0, 200)),
                authorId: attributes.authorId,
            });
            const findUser = Server.data.users.find((user) => user.id === attributes.authorId);
            if (findUser) {
                findUser.courses.push(courseId);
            }
        }
        await Server.save();

        return this.createServerResponse(true);
    }
    /** deletes a course based on the uuid */
    static async deleteCourse(courseId: string) {
        if (!this.authenticate(null, courseId)) return this.createServerResponse(false, ['unauthenticated']);

        const existingCourseIndex = Server.data.courses.findIndex(course => course.id === courseId);
        if (existingCourseIndex > -1) {
            Server.data.courses.splice(existingCourseIndex, 1);
            await Server.save();

            return this.createServerResponse(true);
        } else {
            return this.createServerResponse(false);
        }
    }
}