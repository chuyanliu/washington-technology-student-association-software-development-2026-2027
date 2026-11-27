import z from 'zod';
import { UGCError } from './parseCMLText.ts';
import { usePopupStore } from '../popup/stores/popup.ts';

export function encapsulateZod<T extends () => any>(callback: T): { result?: ReturnType<T>, errors: string[] } {
    const errors: string[] = [];
    try {
        return { result: callback(), errors };
    } catch (e: any) {
        if (e instanceof z.ZodError) {
            errors.push(`Zod: ${JSON.stringify(e.issues)}`);
            console.error('zod errors:', e.issues, '_cmlNode' in e ? e._cmlNode : e);
            usePopupStore().alert(JSON.stringify(e.issues), 'Zod Error');
        } else if (e instanceof UGCError) {
            errors.push(`User error: ${e.message}`);
            console.error('user error:', e);
            usePopupStore().alert(`Message: ${e.message}\n\nCheck console for more details.`, 'UGC Error');
        } else {
            errors.push(`System error: ${e.message}`);
            console.error('!!!!!CODING ERROR!!!!!', e);
        }
    }
    return { result: undefined, errors };
}