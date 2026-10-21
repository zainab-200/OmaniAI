import { Button } from '@/components/ui/button';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { AlertCircle, Check, Copy, FileText, LoaderCircle, MessageSquareText, PenLine, RotateCcw, Send } from 'lucide-react';
import { FormEventHandler, KeyboardEvent, useEffect, useRef, useState } from 'react';

type Task = 'chat' | 'summarize' | 'write';
type Message = { id: number; role: 'user' | 'assistant'; content: string; truncated?: boolean };

interface AssistantProps {
    configured: boolean;
    dailyLimit: number;
    remainingToday: number;
    maxMessageChars: number;
    maxHistoryMessages: number;
}

const taskIcons = { chat: MessageSquareText, summarize: FileText, write: PenLine };

/** Reads Laravel's XSRF-TOKEN cookie so the JSON request passes CSRF protection. */
function xsrfToken(): string {
    const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
}

let nextId = 1;

export default function Assistant({ configured, dailyLimit, remainingToday, maxMessageChars, maxHistoryMessages }: AssistantProps) {
    const { t } = useLocale();
    const ta = t.assistant;

    const [task, setTask] = useState<Task>('chat');
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [remaining, setRemaining] = useState(remainingToday);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const endRef = useRef<HTMLDivElement>(null);

    const breadcrumbs: BreadcrumbItem[] = [{ title: ta.pageTitle, href: '/assistant' }];
    const canSend = configured && !sending && input.trim().length > 0 && input.length <= maxMessageChars && remaining > 0;

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages, sending]);

    const changeTask = (next: Task) => {
        if (next === task) return;
        setTask(next);
        setMessages([]);
        setError(null);
    };

    const reset = () => {
        setMessages([]);
        setError(null);
        setInput('');
    };

    const send = async () => {
        if (!canSend) return;

        const text = input.trim();
        const history = messages.slice(-maxHistoryMessages).map(({ role, content }) => ({ role, content }));

        setMessages((prev) => [...prev, { id: nextId++, role: 'user', content: text }]);
        setInput('');
        setError(null);
        setSending(true);

        try {
            const response = await fetch(route('assistant.chat'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': xsrfToken(),
                },
                body: JSON.stringify({ task, message: text, history }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                // Validation (422) returns { message, errors }, other failures { message }.
                setError(data.message ?? ta.genericError);
                setInput(text); // give the text back so the user can retry
                setMessages((prev) => prev.slice(0, -1));
                return;
            }

            setMessages((prev) => [...prev, { id: nextId++, role: 'assistant', content: data.reply, truncated: data.truncated }]);
            if (typeof data.remainingToday === 'number') setRemaining(data.remainingToday);
        } catch {
            setError(ta.genericError);
            setInput(text);
            setMessages((prev) => prev.slice(0, -1));
        } finally {
            setSending(false);
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        void send();
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void send();
        }
    };

    const copy = async (message: Message) => {
        try {
            await navigator.clipboard.writeText(message.content);
            setCopiedId(message.id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            // Clipboard can be blocked by the browser; nothing else to do.
        }
    };

    const mode = ta.modes[task];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={ta.pageTitle} />

            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4 md:p-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">{ta.title}</h1>
                        <p className="text-muted-foreground text-sm">{ta.description}</p>
                    </div>
                    {messages.length > 0 && (
                        <Button variant="outline" size="sm" onClick={reset} disabled={sending}>
                            <RotateCcw />
                            {ta.newChat}
                        </Button>
                    )}
                </header>

                {!configured && (
                    <div
                        role="alert"
                        className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        {ta.notConfigured}
                    </div>
                )}

                {/* Mode tabs */}
                <div>
                    <div role="tablist" className="bg-muted inline-flex gap-1 rounded-lg p-1">
                        {(Object.keys(ta.modes) as Task[]).map((key) => {
                            const Icon = taskIcons[key];
                            return (
                                <button
                                    key={key}
                                    role="tab"
                                    aria-selected={task === key}
                                    onClick={() => changeTask(key)}
                                    disabled={sending}
                                    className={cn(
                                        'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                                        task === key ? 'bg-background font-medium shadow-xs' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <Icon className="size-4" />
                                    {ta.modes[key].label}
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-muted-foreground mt-1.5 text-xs">{ta.modeChangeNote}</p>
                </div>

                {/* Conversation */}
                <section aria-live="polite" className="bg-card flex min-h-64 flex-1 flex-col gap-4 rounded-2xl border p-4">
                    {messages.length === 0 && !sending && <p className="text-muted-foreground m-auto max-w-sm text-center text-sm">{mode.empty}</p>}

                    {messages.map((message) => (
                        <div key={message.id} className={cn('flex flex-col gap-1', message.role === 'user' ? 'items-start' : 'items-end')}>
                            <span className="text-muted-foreground text-xs">{message.role === 'user' ? ta.you : ta.ai}</span>
                            <div
                                dir="auto"
                                className={cn(
                                    'max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap',
                                    message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted',
                                )}
                            >
                                {message.content}
                            </div>
                            {message.role === 'assistant' && (
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => copy(message)}>
                                        {copiedId === message.id ? <Check /> : <Copy />}
                                        {copiedId === message.id ? ta.copied : ta.copy}
                                    </Button>
                                    {message.truncated && <span className="text-xs text-amber-700 dark:text-amber-400">{ta.truncated}</span>}
                                </div>
                            )}
                        </div>
                    ))}

                    {sending && (
                        <div className="text-muted-foreground flex items-center justify-end gap-2 text-sm">
                            <LoaderCircle className="size-4 animate-spin" />
                            {ta.sending}
                        </div>
                    )}
                    <div ref={endRef} />
                </section>

                {error && (
                    <div
                        role="alert"
                        className="flex gap-2 rounded-lg border border-red-600/20 bg-red-600/10 p-3 text-sm text-red-700 dark:text-red-400"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* Composer */}
                <form onSubmit={submit} className="space-y-2">
                    <textarea
                        dir="auto"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={onKeyDown}
                        placeholder={mode.placeholder}
                        aria-label={mode.placeholder}
                        disabled={!configured || sending}
                        rows={task === 'summarize' ? 6 : 3}
                        className="border-input bg-background focus-visible:ring-ring w-full resize-y rounded-xl border px-3 py-2 text-sm shadow-xs focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                            <span>{format(ta.remaining, { count: remaining, limit: dailyLimit })}</span>
                            <span className={cn(input.length > maxMessageChars && 'text-red-600')} dir="ltr">
                                {format(ta.chars, { count: input.length, max: maxMessageChars })}
                            </span>
                            <span className="hidden sm:inline">{ta.shortcut}</span>
                        </div>
                        <Button type="submit" disabled={!canSend}>
                            {sending ? <LoaderCircle className="animate-spin" /> : <Send className="rtl:-scale-x-100" />}
                            {ta.send}
                        </Button>
                    </div>
                    <p className="text-muted-foreground text-xs">
                        {ta.historyNote} {ta.disclaimer}
                    </p>
                </form>
            </div>
        </AppLayout>
    );
}
