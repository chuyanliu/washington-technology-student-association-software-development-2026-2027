import z from "zod";

export function uuidWithZod() {
    return z.string().refine((x) => !x.includes('@'), { message: 'Invalid uuid' })
}

export function safeJoinUuid(...args: string[]) {
    return args.join('@');
}