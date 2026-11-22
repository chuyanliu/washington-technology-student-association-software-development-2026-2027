import z from "zod";
import { uuidWithZod } from "./utils/uuidWithZod.ts";

/** Defines the attributes of all Page markup nodes */
export const PMLAttributeShapes = {
    Quiz: z.object({
        id: uuidWithZod(),
        shuffle: z.stringbool().default(false)
    }),
    Question: z.object({
        id: uuidWithZod(),
        multiple: z.stringbool().default(false),
        shuffle: z.stringbool().default(false),
        type: z.enum(['mcq', 'frq', 'dropdown']).default('mcq')
    }),
    Answer: z.object({
        id: uuidWithZod(),
        correct: z.stringbool().default(false)
    }),
} as const;