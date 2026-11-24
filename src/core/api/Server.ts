type TableUser = {
    uuid: string;
    username: string;
    first: string;
    last?: string;
    courses: string[]
}

type TableCourse = {
    uuid: string;
    data: string;
    title: string;
    description: string;
    authorUuid: string;
    authorName?: string;
}

type Tables = {
    users: TableUser[];
    courses: TableCourse[];
}

const tables: Tables = {
    users: [
        {
            uuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
            username: 'jdoe',
            first: 'John',
            last: 'Doe',
            courses: ['8ad49901-970f-4725-b55e-498a43e665e0', '8ad49901-970f-4725-b55e-498a43e665e1', '8ad49901-970f-4725-b55e-498a43e665e2']
        }
    ],
    courses: [
        {
            uuid: '8ad49901-970f-4725-b55e-498a43e665e0',
            data: `<Course id="8ad49901-970f-4725-b55e-498a43e665e0" name="Example Course" description="" authorId="e5499d60-a8f5-4e26-aea8-2f3e369a0a5b"><Lesson id="63ed991a-b529-42de-8759-b634a7f7024b" name="test Lesson"><Page id="edd5b3aa-9de8-4ba5-b566-d9079ef95c18" name="Test Page"><TextFrame>This is an example course assigned under a user</TextFrame></Page></Lesson></Course>`,
            title: 'Example Course',
            description: '',
            authorUuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        },
        {
            uuid: '8ad49901-970f-4725-b55e-498a43e665e1',
            data: `<Course id="8ad49901-970f-4725-b55e-498a43e665e0" name="Example Course" description="" authorId="e5499d60-a8f5-4e26-aea8-2f3e369a0a5b"><Lesson id="63ed991a-b529-42de-8759-b634a7f7024b" name="test Lesson"><Page id="edd5b3aa-9de8-4ba5-b566-d9079ef95c18" name="Test Page"><TextFrame>This is an example course assigned under a user</TextFrame></Page></Lesson></Course>`,
            title: 'Example Course 1',
            description: '',
            authorUuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        },
        {
            uuid: '8ad49901-970f-4725-b55e-498a43e665e2',
            data: `<Course id="8ad49901-970f-4725-b55e-498a43e665e0" name="Example Course" description="" authorId="e5499d60-a8f5-4e26-aea8-2f3e369a0a5b"><Lesson id="63ed991a-b529-42de-8759-b634a7f7024b" name="test Lesson"><Page id="edd5b3aa-9de8-4ba5-b566-d9079ef95c18" name="Test Page"><TextFrame>This is an example course assigned under a user</TextFrame></Page></Lesson></Course>`,
            title: 'Example Course 2',
            description: 'THIS IS THE DESCRIPTION TEXT',
            authorUuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        },
        {
            uuid: '8ad49901-970f-4725-b55e-498a43e665e3',
            data: `<Course id="8ad49901-970f-4725-b55e-498a43e665e0" name="Example Course" description="" authorId="e5499d60-a8f5-4e26-aea8-2f3e369a0a5b"><Lesson id="63ed991a-b529-42de-8759-b634a7f7024b" name="test Lesson"><Page id="edd5b3aa-9de8-4ba5-b566-d9079ef95c18" name="Test Page"><TextFrame>This is an example course assigned under a user</TextFrame></Page></Lesson></Course>`,
            title: 'Example Course 3',
            description: '',
            authorUuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        },
        {
            uuid: '8ad49901-970f-4725-b55e-498a43e665e4',
            data: `<Course id="8ad49901-970f-4725-b55e-498a43e665e0" name="Example Course" description="" authorId="e5499d60-a8f5-4e26-aea8-2f3e369a0a5b"><Lesson id="63ed991a-b529-42de-8759-b634a7f7024b" name="test Lesson"><Page id="edd5b3aa-9de8-4ba5-b566-d9079ef95c18" name="Test Page"><TextFrame>This is an example course assigned under a user</TextFrame></Page></Lesson></Course>`,
            title: 'Example Course 4',
            description: '',
            authorUuid: 'e5499d60-a8f5-4e26-aea8-2f3e369a0a5b',
        }
    ]
}

// type EndpointRequest = {
//     emptyRequest: null | undefined | {}
//     uuidRequest: {
//         uuid: string
//     }
// }

// type Endpoints = {
//     getUser: {
//         request: EndpointRequest['uuidRequest'];
//         response: TableUser;
//     };
//     getUserCourses: {
//         request: EndpointRequest['uuidRequest'];
//         response: TableCourse[];
//     };
//     getCourse: {
//         request: EndpointRequest['uuidRequest'];
//         response: TableCourse;
//     };
//     getCourses: {
//         request: EndpointRequest['emptyRequest'];
//         response: TableCourse[];
//     };
// }

function processCourse(course?: TableCourse) {
    if (!course) return null;
    const user = tables.users.find(e => e.uuid === course.authorUuid);
    course.authorName = user ? [user.first, user.last].filter(Boolean).join(' ') : 'Deleted User';
    return course;
}

export class Server {
    // static async api<T extends keyof Endpoints>(endpoint: T, request: Endpoints[T]['request']): Promise<Endpoints[T]['response'] | null> {
    //     switch (endpoint) {
    //         case 'getUser':
    //             return tables.users.find((user) => user.uuid === request.uuid) ?? null;
    //         case 'getUserCourses':
    //             return tables.courses.filter((course) => tables.users.find((user) => user.uuid === request.uuid)?.courses?.includes?.(course.uuid)) ?? null;
    //         case 'getCourse':
    //             return tables.courses.find((course) => course.uuid === request.uuid) ?? null;
    //         case 'getCourses':
    //             return tables.courses;
    //         default:
    //             console.error(`[api] unknown enpoint "${endpoint}"`, request);
    //             return null;
    //     }
    // }
    static async getUser(uuid: string) {
        return tables.users.find((user) => user.uuid === uuid) ?? null;
    }
    static async getUserCourses(uuid: string) {
        return tables.courses.filter((course) => tables.users.find((user) => user.uuid === uuid)?.courses?.includes?.(course.uuid)) ?? null;
    }
    static async getCourse(uuid: string) {
        return processCourse(tables.courses.find((course) => course.uuid === uuid)) ?? null;
    }
    static async getCourses() {
        return tables.courses.map(processCourse).filter(e => e !== null && typeof e === 'object');
    }
}