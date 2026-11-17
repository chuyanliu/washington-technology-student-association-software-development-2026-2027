import z from "zod";

/** Defines the attributes of all Course markup nodes */
export const CMLAttributeShapes = {
    Course: z.object({
        uuid: z.string(),
        name: z.string()
    }),
    Lesson: z.object({
        uuid: z.string(),
        name: z.string()
    }),
    Page: z.object({
        uuid: z.string(),
        name: z.string(),
        type: z.enum(['normal', 'quiz']).default('normal')
    }),
} as const;

console.log(CMLAttributeShapes);