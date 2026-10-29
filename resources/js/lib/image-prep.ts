/**
 * Prepares an image for the assistant, entirely in the browser:
 * - re-draws it on a canvas, which drops EXIF metadata such as GPS location;
 * - scales it down to MAX_SIDE (fewer tokens, faster upload);
 * - returns a small thumbnail for the chat history (the full image is never stored).
 * Formats the browser can't decode (e.g. HEIC on most browsers) fail with 'unsupported'.
 */

export type PreparedImage = { dataUrl: string; thumb: string };

export class ImagePrepError extends Error {
    constructor(public readonly reason: 'unsupported' | 'too_large') {
        super(reason);
    }
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIDE = 2048;
const THUMB_SIDE = 160;

export const ACCEPT_ATTRIBUTE = ACCEPTED.join(',');

function load(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new ImagePrepError('unsupported'));
        };
        img.src = url;
    });
}

function draw(img: HTMLImageElement, maxSide: number, quality: number): string {
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ImagePrepError('unsupported');

    // JPEG has no transparency: paint white behind transparent PNG/WebP/GIF areas.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', quality);
}

/** Bytes represented by a base64 data URL. */
function byteSize(dataUrl: string): number {
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    return Math.floor((base64.length * 3) / 4);
}

export async function prepareImage(file: File, maxBytes: number): Promise<PreparedImage> {
    if (!ACCEPTED.includes(file.type)) throw new ImagePrepError('unsupported');

    const img = await load(file);
    if (!img.naturalWidth || !img.naturalHeight) throw new ImagePrepError('unsupported');

    // Lower the quality step by step if a busy photo is still above the limit.
    for (const quality of [0.85, 0.7, 0.55]) {
        const dataUrl = draw(img, MAX_SIDE, quality);
        if (byteSize(dataUrl) <= maxBytes) {
            return { dataUrl, thumb: draw(img, THUMB_SIDE, 0.7) };
        }
    }

    throw new ImagePrepError('too_large');
}
