import PMLQuestion from "@/components/pml-nodes/PMLQuestion.vue";
import z from "zod";

export const PMLAttributeShapes = {
    Question: z.object({
        uuid: z.string(),
        prompt: z.string(),
        multiple: z.stringbool().default(false),
        type: z.enum(['mcq', 'frq', 'dropdown']).default('mcq')
    }),
    Answer: z.object({
        uuid: z.string(),
        correct: z.stringbool().default(false),
        value: z.string()
    }),
} as const;

/** Defines all custom Page markup nodes */
export const PMLNodes = {
    Question: PMLQuestion
} as const;