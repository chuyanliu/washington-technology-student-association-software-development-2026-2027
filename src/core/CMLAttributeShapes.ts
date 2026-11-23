import z from "zod";
import { uuidWithZod } from "./utils/uuidWithZod.ts";

/** Defines the attributes of all Course markup nodes */
export const CMLAttributeShapes = {
    Course: z.object({
        id: uuidWithZod(),
        name: z.string(),
        description: z.string(),
        authorId: z.string().default('unknown')
    }),
    Lesson: z.object({
        id: uuidWithZod(),
        name: z.string()
    }),
    Page: z.object({
        id: uuidWithZod(),
        name: z.string()
    }),
} as const;