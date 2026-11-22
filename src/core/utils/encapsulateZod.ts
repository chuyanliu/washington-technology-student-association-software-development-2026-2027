import z from 'zod';
import { UGCError } from './parseCMLText.ts';

export function encapsulateZod<T extends () => any>(callback: T): { result?: ReturnType<T>, errors: string[] } {
    const errors: string[] = [];
    try {
        return { result: callback(), errors };
    } catch (e: any) {
        if (e instanceof z.ZodError) {
            errors.push(`Zod: ${JSON.stringify(e.issues)}`);
            console.error('zod errors:', e.issues, '_cmlNode' in e ? e._cmlNode : e);
        } else if (e instanceof UGCError) {
            errors.push(`User error: ${e.message}`);
            console.error('user error:', e);
        } else {
            errors.push(`System error: ${e.message}`);
            console.error('!!!!!CODING ERROR!!!!!', e);
        }
    }
    return { result: undefined, errors };
}