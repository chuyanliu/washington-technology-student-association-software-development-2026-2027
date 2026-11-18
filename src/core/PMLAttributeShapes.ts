import PMLQuestion from "@/components/pml-nodes/PMLQuestion.vue";
import z from "zod";

export const PMLAttributeShapes = {
    Question: z.object({
        id: z.string(),
        multiple: z.stringbool().default(false),
        shuffle: z.stringbool().default(false),
        type: z.enum(['mcq', 'frq', 'dropdown']).default('mcq')
    }),
    Answer: z.object({
        id: z.string(),
        correct: z.stringbool().default(false)
    }),
} as const;

/** Defines all custom Page markup nodes */
export const PMLNodes = {
    Question: PMLQuestion
} as const;