import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CodeBlockProps {
    code: string;
    copyLabel: string;
    copiedLabel: string;
    /** Optional tabs: when given, the block shows one tab per entry. */
    tabs?: { id: string; label: string; code: string }[];
    className?: string;
}

/** Dark, always-LTR code panel with a copy button and optional language tabs. */
export default function CodeBlock({ code, copyLabel, copiedLabel, tabs, className }: CodeBlockProps) {
    const [active, setActive] = useState(tabs?.[0]?.id);
    const [copied, setCopied] = useState(false);

    const current = tabs?.find((tab) => tab.id === active)?.code ?? code;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(current);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard may be blocked; the code can still be selected by hand.
        }
    };

    return (
        <div dir="ltr" className={cn('max-w-full min-w-0 overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100', className)}>
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-2 py-1.5">
                <div role="tablist" className="flex flex-wrap gap-1">
                    {tabs?.map((tab) => (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={tab.id === active}
                            onClick={() => {
                                setActive(tab.id);
                                setCopied(false);
                            }}
                            className={cn(
                                'rounded-md px-2.5 py-1 text-xs transition-colors',
                                tab.id === active ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white',
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={copy}
                    className="h-7 px-2 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
                >
                    {copied ? <Check /> : <Copy />}
                    {copied ? copiedLabel : copyLabel}
                </Button>
            </div>
            <pre className="overflow-x-auto p-4 text-xs leading-relaxed">
                <code>{current}</code>
            </pre>
        </div>
    );
}
