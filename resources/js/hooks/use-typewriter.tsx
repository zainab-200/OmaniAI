import { useEffect, useState } from 'react';

/**
 * Shows `text` a few characters at a time, like typing, when `enabled` is true.
 * The whole reply takes at most ~4.5 s however long it is, and appears at once
 * when "reduce motion" is turned on.
 */
export function useTypewriter(text: string, enabled: boolean): { shown: string; typing: boolean } {
    const [length, setLength] = useState(enabled ? 0 : text.length);

    useEffect(() => {
        const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!enabled || reduce) {
            setLength(text.length);
            return;
        }

        setLength(0);
        const totalMs = Math.min(4500, Math.max(900, text.length * 22));
        const start = performance.now();
        let frame = 0;

        const tick = (now: number) => {
            const next = Math.ceil(text.length * Math.min(1, (now - start) / totalMs));
            setLength(next);
            if (next < text.length) frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [text, enabled]);

    return { shown: text.slice(0, length), typing: length < text.length };
}
