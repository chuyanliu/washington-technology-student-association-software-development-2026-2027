export function downloadTextFile(content: string, filename: string = 'download.txt', mimeType: string = 'text/plain;charset=utf-8') {
    const blob: Blob = new Blob([content], { type: mimeType });
    const url: string = URL.createObjectURL(blob);
    const a: HTMLAnchorElement = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout((): void => URL.revokeObjectURL(url), 1000);
}

interface UploadedTextFile {
    name: string;
    type: string;
    size: number;
    text: string;
}

interface UploadTextFileOptions<M extends boolean = false> {
    accept?: string;
    multiple?: M;
}

export function uploadTextFile(options: UploadTextFileOptions<true> & { multiple: true }): Promise<UploadedTextFile[] | null>;
export function uploadTextFile(options?: UploadTextFileOptions<false> | (UploadTextFileOptions<boolean> & { multiple?: false | undefined })): Promise<UploadedTextFile | null>;
export function uploadTextFile(options: UploadTextFileOptions<boolean> & { multiple: boolean }): Promise<UploadedTextFile[] | UploadedTextFile | null>;
export async function uploadTextFile({ accept = '.json', multiple = false }: UploadTextFileOptions<boolean> = {}): Promise<UploadedTextFile[] | UploadedTextFile | null> {
    return new Promise((resolve, reject) => {
        const input: HTMLInputElement = document.createElement('input');
        input.type = 'file';
        input.accept = accept;
        input.multiple = multiple;
        input.style.display = 'none';
        document.body.appendChild(input);

        const cleanup = (): void => input.remove();

        input.addEventListener('change', async (): Promise<void> => {
            const files: File[] = Array.from(input.files || []);
            if (files.length === 0) { cleanup(); resolve(null); return; }

            try {
                const results: UploadedTextFile[] = await Promise.all(files.map(async (file: File): Promise<UploadedTextFile> => ({ name: file.name, type: file.type, size: file.size, text: await file.text() })));
                cleanup();
                resolve(multiple ? results : results[0]);
            } catch (error: unknown) {
                cleanup();
                reject(error);
            }
        }, { once: true });

        input.addEventListener('cancel', (): void => { cleanup(); resolve(null); }, { once: true });
        input.click();
    });
}