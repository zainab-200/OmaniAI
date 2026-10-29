import AppLogoIcon from '@/components/app-logo-icon';
import ChatMarkdown from '@/components/chat-markdown';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import WaterRipple from '@/components/water-ripple';
import { format, useLocale } from '@/hooks/use-locale';
import { useTypewriter } from '@/hooks/use-typewriter';
import AppLayout from '@/layouts/app-layout';
import { type ChatMessage, type Conversation, type Source, type Task, isSource, newId, titleFrom } from '@/lib/chat-storage';
import { activeChatId, setActiveChat, setBusy, updateConversations, useChats } from '@/lib/chat-store';
import { ACCEPT_ATTRIBUTE, ImagePrepError, type PreparedImage, prepareImage } from '@/lib/image-prep';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowUp,
    Check,
    Copy,
    FileText,
    Globe,
    LoaderCircle,
    MessageSquareText,
    Paperclip,
    PenLine,
    Plus,
    RotateCcw,
    X,
} from 'lucide-react';
import { FormEventHandler, KeyboardEvent, useEffect, useRef, useState } from 'react';

interface AssistantProps {
    configured: boolean;
    dailyLimit: number;
    remainingToday: number;
    maxMessageChars: number;
    maxHistoryMessages: number;
    webSearchAvailable: boolean;
    linkReadingAvailable: boolean;
    imagesAvailable: boolean;
    maxImageBytes: number;
}

type Reply = { ok: true; reply: string; truncated: boolean; sources: Source[]; remainingToday?: number } | { ok: false; message: string };

const taskIcons = { chat: MessageSquareText, summarize: FileText, write: PenLine };
const TASKS: Task[] = ['chat', 'summarize', 'write'];

/** Reads Laravel's XSRF-TOKEN cookie so the JSON request passes CSRF protection. */
function xsrfToken(): string {
    const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
}

/** A reply's text; the newest reply appears as if typed (hooks/use-typewriter). */
function ReplyText({ content, animate }: { content: string; animate: boolean }) {
    const { shown } = useTypewriter(content, animate);
    return <ChatMarkdown content={shown} />;
}

export default function Assistant({
    configured,
    dailyLimit,
    remainingToday,
    maxMessageChars,
    maxHistoryMessages,
    webSearchAvailable,
    linkReadingAvailable,
    imagesAvailable,
    maxImageBytes,
}: AssistantProps) {
    const { t } = useLocale();
    const ta = t.assistant;
    const th = ta.history;
    const user = usePage<SharedData>().props.auth.user;
    const userId = user.id;
    const firstName = user.name.trim().split(/\s+/)[0];

    // Chats are shared with the side menu (listed under "Text assistant"); see lib/chat-store.ts.
    const { conversations, activeId, storageFailed } = useChats(userId);
    const [draftTask, setDraftTask] = useState<Task>('chat');

    const [input, setInput] = useState('');
    const [attachment, setAttachment] = useState<PreparedImage | null>(null);
    const [preparing, setPreparing] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    // Full-size images of this visit only, by user-message id, so "regenerate" can resend them.
    const fullImages = useRef(new Map<string, string>());
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [remaining, setRemaining] = useState(remainingToday);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [freshId, setFreshId] = useState<string | null>(null);
    const [webSearch, setWebSearch] = useState(false);
    // What the waiting line says: reading a linked page, searching the web, or just thinking.
    const [activity, setActivity] = useState<'thinking' | 'searching' | 'reading'>('thinking');

    const endRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const breadcrumbs: BreadcrumbItem[] = [{ title: ta.pageTitle, href: '/assistant' }];

    const active = conversations.find((c) => c.id === activeId) ?? null;
    const task: Task = active?.task ?? draftTask;
    const messages = active?.messages ?? [];
    const mode = ta.modes[task];
    const isEmpty = messages.length === 0;

    const canSend =
        configured && !sending && !preparing && (input.trim().length > 0 || !!attachment) && input.length <= maxMessageChars && remaining > 0;

    const attach = async (file: File | undefined | null) => {
        if (!file || !imagesAvailable || sending) return;
        setPreparing(true);
        setError(null);
        try {
            setAttachment(await prepareImage(file, maxImageBytes));
        } catch (e) {
            const tooLarge = e instanceof ImagePrepError && e.reason === 'too_large';
            setError(tooLarge ? format(ta.imageTooLarge, { mb: Math.round((maxImageBytes / 1048576) * 10) / 10 }) : ta.imageUnsupported);
        } finally {
            setPreparing(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    // While a reply is on its way, the side menu waits before switching chats.
    useEffect(() => {
        setBusy(sending);
        return () => setBusy(false);
    }, [sending]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages.length, sending]);

    // Grow the composer with its content, up to a limit.
    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
    }, [input]);

    const updateMessages = (id: string, change: (messages: ChatMessage[]) => ChatMessage[]) => {
        updateConversations((prev) => prev.map((c) => (c.id === id ? { ...c, messages: change(c.messages), updatedAt: Date.now() } : c)));
    };

    const startNewChat = (nextTask: Task = task) => {
        if (sending) return;
        setActiveChat(null);
        setDraftTask(nextTask);
        setError(null);
        textareaRef.current?.focus();
    };

    const chooseTask = (next: Task) => {
        if (next === task) return;
        // Same rule as before: a different mode means a different conversation.
        if (isEmpty) setDraftTask(next);
        else startNewChat(next);
    };

    const request = async (text: string, history: ChatMessage[], forTask: Task, withSearch: boolean, image?: string): Promise<Reply> => {
        setActivity(linkReadingAvailable && /https?:\/\//i.test(text) ? 'reading' : withSearch ? 'searching' : 'thinking');

        try {
            const response = await fetch(route('assistant.chat'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': xsrfToken(),
                },
                body: JSON.stringify({
                    task: forTask,
                    message: text,
                    // An image-only message has no text; the server needs some text in the history.
                    history: history.slice(-maxHistoryMessages).map(({ role, content }) => ({ role, content: content || '[image]' })),
                    web_search: withSearch,
                    ...(image ? { image } : {}),
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                // Validation (422) returns { message, errors }, other failures { message }.
                return { ok: false, message: data.message ?? ta.genericError };
            }

            return {
                ok: true,
                reply: data.reply,
                truncated: !!data.truncated,
                sources: Array.isArray(data.sources) ? data.sources.filter(isSource) : [],
                remainingToday: data.remainingToday,
            };
        } catch {
            return { ok: false, message: ta.genericError };
        }
    };

    const answer = (result: Extract<Reply, { ok: true }>, withSearch: boolean): ChatMessage => ({
        id: newId(),
        role: 'assistant',
        content: result.reply,
        truncated: result.truncated,
        ...(withSearch ? { searched: true } : {}),
        ...(withSearch || result.sources.length > 0 ? { sources: result.sources } : {}),
    });

    const send = async (raw: string = input) => {
        const text = raw.trim();
        const image = attachment;
        if (!configured || sending || preparing || (!text && !image) || text.length > maxMessageChars || remaining <= 0) return;

        let id = activeId;
        const history = messages;
        const isNew = !id;

        if (!id) {
            id = newId();
            const created: Conversation = { id, title: titleFrom(text || ta.imageTitle), task, messages: [], updatedAt: Date.now() };
            updateConversations((prev) => [created, ...prev]);
            setActiveChat(id);
        }

        const userMessage: ChatMessage = { id: newId(), role: 'user', content: text, ...(image ? { image: image.thumb } : {}) };
        if (image) fullImages.current.set(userMessage.id, image.dataUrl);
        updateMessages(id, (m) => [...m, userMessage]);
        setInput('');
        setAttachment(null);
        setError(null);
        setSending(true);

        const withSearch = webSearchAvailable && webSearch;
        const result = await request(text, history, task, withSearch, image?.dataUrl);

        if (result.ok) {
            const reply = answer(result, withSearch);
            setFreshId(reply.id); // only the newest reply types itself out
            updateMessages(id, (m) => [...m, reply]);
            if (typeof result.remainingToday === 'number') setRemaining(result.remainingToday);
        } else {
            setError(result.message);
            setInput(text); // give the text (and image) back so the user can retry
            setAttachment(image);
            if (isNew) {
                const failedId = id;
                updateConversations((prev) => prev.filter((c) => c.id !== failedId));
                if (activeChatId() === failedId) setActiveChat(null);
            } else {
                updateMessages(id, (m) => m.filter((message) => message.id !== userMessage.id));
            }
        }

        setSending(false);
    };

    const regenerate = async () => {
        const last = messages[messages.length - 1];
        const question = messages[messages.length - 2];
        if (!active || sending || remaining <= 0 || last?.role !== 'assistant' || question?.role !== 'user') return;
        const image = question.image ? fullImages.current.get(question.id) : undefined;
        if (question.image && !image) return; // the full image is gone after a reload

        const id = active.id;
        updateMessages(id, (m) => m.filter((message) => message.id !== last.id));
        setError(null);
        setSending(true);

        const withSearch = webSearchAvailable && !!last.searched;
        const result = await request(question.content, messages.slice(0, -2), active.task, withSearch, image);

        if (result.ok) {
            const reply = answer(result, withSearch);
            setFreshId(reply.id); // only the newest reply types itself out
            updateMessages(id, (m) => [...m, reply]);
            if (typeof result.remainingToday === 'number') setRemaining(result.remainingToday);
        } else {
            setError(result.message);
            updateMessages(id, (m) => [...m, last]); // keep the previous answer
        }

        setSending(false);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        void send();
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        // Enter sends, Shift+Enter adds a line; never send while an IME is composing text.
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void send();
        }
    };

    const copy = async (message: ChatMessage) => {
        try {
            await navigator.clipboard.writeText(message.content);
            setCopiedId(message.id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            // Clipboard can be blocked by the browser; nothing else to do.
        }
    };

    const composer = (
        <form
            onSubmit={submit}
            className="w-full"
            onDragOver={(e) => {
                if (imagesAvailable && e.dataTransfer.types.includes('Files')) e.preventDefault();
            }}
            onDrop={(e) => {
                if (!imagesAvailable || e.dataTransfer.files.length === 0) return;
                e.preventDefault();
                void attach(e.dataTransfer.files[0]);
            }}
        >
            <div className="bg-card focus-within:ring-ring/40 rounded-[1.75rem] border p-2 shadow-[0_2px_12px_rgb(0_0_0/0.06)] transition-shadow focus-within:ring-2">
                {(attachment || preparing) && (
                    <div className="flex px-2 pt-1">
                        {attachment ? (
                            <div className="relative">
                                <img src={attachment.thumb} alt={ta.imageAlt} className="size-16 rounded-xl border object-cover" />
                                <button
                                    type="button"
                                    onClick={() => setAttachment(null)}
                                    aria-label={ta.removeImage}
                                    disabled={sending}
                                    className="bg-foreground text-background absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full shadow"
                                >
                                    <X className="size-3" />
                                </button>
                            </div>
                        ) : (
                            <div className="text-muted-foreground flex h-16 items-center gap-2 text-xs">
                                <LoaderCircle className="size-4 animate-spin" />
                                {ta.preparingImage}
                            </div>
                        )}
                    </div>
                )}
                <textarea
                    ref={textareaRef}
                    dir="auto"
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    onPaste={(e) => {
                        const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
                        if (imagesAvailable && file) {
                            e.preventDefault();
                            void attach(file);
                        }
                    }}
                    placeholder={mode.placeholder}
                    aria-label={mode.placeholder}
                    disabled={!configured}
                    className="placeholder:text-muted-foreground block max-h-[220px] min-h-11 w-full resize-none bg-transparent px-3 py-2.5 text-base leading-relaxed focus:outline-none disabled:opacity-60"
                />
                <div className="flex items-center gap-2 px-1">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" className="size-9" aria-label={ta.options} disabled={sending}>
                                <Plus className="size-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="w-56">
                            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">{ta.mode}</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={task} onValueChange={(v) => chooseTask(v as Task)}>
                                {TASKS.map((key) => {
                                    const Icon = taskIcons[key];
                                    return (
                                        <DropdownMenuRadioItem key={key} value={key} className="gap-2">
                                            <Icon className="size-4" />
                                            {ta.modes[key].label}
                                        </DropdownMenuRadioItem>
                                    );
                                })}
                            </DropdownMenuRadioGroup>
                            {!isEmpty && (
                                <>
                                    <DropdownMenuSeparator />
                                    <p className="text-muted-foreground px-2 py-1.5 text-xs">{ta.modeChangeNote}</p>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {imagesAvailable && (
                        <>
                            <input
                                ref={fileRef}
                                type="file"
                                accept={ACCEPT_ATTRIBUTE}
                                className="hidden"
                                onChange={(e) => void attach(e.target.files?.[0])}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-9"
                                onClick={() => fileRef.current?.click()}
                                aria-label={ta.addImage}
                                title={ta.addImage}
                                disabled={sending || preparing}
                            >
                                <Paperclip className="size-5" />
                            </Button>
                        </>
                    )}

                    {webSearchAvailable && (
                        <button
                            type="button"
                            onClick={() => setWebSearch((on) => !on)}
                            aria-pressed={webSearch}
                            title={ta.webSearch}
                            disabled={sending}
                            className={cn(
                                'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:opacity-50',
                                webSearch
                                    ? 'border-primary/30 bg-primary/10 text-primary'
                                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                            )}
                        >
                            <Globe className="size-3.5" />
                            {ta.webSearchShort}
                        </button>
                    )}

                    <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
                        {(() => {
                            const Icon = taskIcons[task];
                            return <Icon className="size-3.5" />;
                        })()}
                        {mode.label}
                    </span>

                    <span
                        dir="ltr"
                        className={cn(
                            'text-muted-foreground ms-auto text-xs tabular-nums',
                            input.length < maxMessageChars * 0.8 && 'sr-only',
                            input.length > maxMessageChars && 'text-red-600',
                        )}
                    >
                        {format(ta.chars, { count: input.length, max: maxMessageChars })}
                    </span>

                    <Button
                        type="submit"
                        size="icon"
                        disabled={!canSend}
                        aria-label={sending ? ta.sending : ta.send}
                        className={cn('size-9', input.length >= maxMessageChars * 0.8 ? '' : 'ms-auto')}
                    >
                        {sending ? <LoaderCircle className="animate-spin" /> : <ArrowUp className="size-5" />}
                    </Button>
                </div>
            </div>
            <p className="text-muted-foreground mt-2 text-center text-xs">
                {format(ta.remaining, { count: remaining, limit: dailyLimit })}
                <span className="hidden sm:inline"> · {ta.shortcut}</span>
                <span className="block sm:inline">
                    <span className="hidden sm:inline"> · </span>
                    {ta.disclaimer}
                </span>
            </p>
        </form>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={ta.pageTitle} />

            <div className="flex h-[calc(100svh-4rem)] min-h-0 md:h-[calc(100svh-5rem)]">
                <section className="flex min-w-0 flex-1 flex-col">
                    {!configured && (
                        <div
                            role="alert"
                            className="mx-auto mt-4 flex w-full max-w-3xl gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            {ta.notConfigured}
                        </div>
                    )}

                    {storageFailed && (
                        <div role="status" className="text-muted-foreground mx-auto mt-3 w-full max-w-3xl px-4 text-center text-xs">
                            {th.storageError}
                        </div>
                    )}

                    {isEmpty ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-4 py-8">
                            <div className="text-center">
                                <div className="anim-glow bg-sunset mx-auto mb-4 flex size-12 items-center justify-center rounded-[0.9rem] text-white shadow-sm">
                                    <AppLogoIcon className="icon-float size-7 fill-current" />
                                </div>
                                <p style={{ '--i': 0 } as React.CSSProperties} className="anim-rise text-sunset text-2xl font-semibold sm:text-3xl">
                                    {format(ta.hello, { name: firstName })}
                                </p>
                                <h1 style={{ '--i': 1 } as React.CSSProperties} className="anim-rise mt-1 text-2xl font-semibold sm:text-3xl">
                                    {ta.greeting}
                                </h1>
                                <p style={{ '--i': 2 } as React.CSSProperties} className="anim-rise text-muted-foreground mt-2 text-sm">
                                    {mode.empty}
                                </p>
                            </div>

                            <div style={{ '--i': 3 } as React.CSSProperties} className="anim-rise w-full max-w-3xl">
                                {composer}
                            </div>

                            <div className="flex max-w-3xl flex-wrap justify-center gap-2">
                                {ta.suggestions[task].map((suggestion, n) => (
                                    <button
                                        key={task + suggestion}
                                        type="button"
                                        data-reveal="train"
                                        style={{ '--i': n + 3 } as React.CSSProperties}
                                        onClick={() => {
                                            setInput(suggestion);
                                            textareaRef.current?.focus();
                                        }}
                                        disabled={!configured}
                                        className="card-lift bg-card hover:bg-accent rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-50"
                                    >
                                        {suggestion}
                                    </button>
                                ))}
                            </div>

                            <p className="text-muted-foreground max-w-md text-center text-xs">{ta.historyNote}</p>
                        </div>
                    ) : (
                        <>
                            <div aria-live="polite" className="min-h-0 flex-1 overflow-y-auto">
                                <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
                                    {messages.map((message, index) =>
                                        message.role === 'user' ? (
                                            <div key={message.id} className="anim-rise flex justify-end">
                                                <div
                                                    dir="auto"
                                                    className="bg-secondary max-w-[85%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap"
                                                >
                                                    <span className="sr-only">{ta.you}: </span>
                                                    {message.image && (
                                                        <img
                                                            src={message.image}
                                                            alt={ta.imageAlt}
                                                            className={cn('max-h-48 rounded-2xl', message.content && 'mb-2')}
                                                        />
                                                    )}
                                                    {message.content}
                                                </div>
                                            </div>
                                        ) : (
                                            <div key={message.id} className="anim-rise flex gap-3">
                                                <div className="bg-sunset mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-white">
                                                    <AppLogoIcon className="size-4 fill-current" />
                                                    <span className="sr-only">{ta.ai}</span>
                                                </div>
                                                <div className="min-w-0 flex-1 text-[15px]">
                                                    <ReplyText content={message.content} animate={message.id === freshId} />
                                                    {message.sources && message.sources.length > 0 && (
                                                        <div className="mt-3">
                                                            <p className="text-muted-foreground mb-1.5 text-xs font-medium">{ta.sources}</p>
                                                            <ol className="flex flex-wrap gap-1.5">
                                                                {message.sources.map((source, n) => (
                                                                    <li key={source.url + n}>
                                                                        <a
                                                                            href={source.url}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer nofollow"
                                                                            title={source.title}
                                                                            className="bg-muted hover:bg-accent inline-flex max-w-64 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors"
                                                                        >
                                                                            <span className="text-muted-foreground tabular-nums">{n + 1}</span>
                                                                            <span dir="auto" className="truncate">
                                                                                {source.site || source.title}
                                                                            </span>
                                                                        </a>
                                                                    </li>
                                                                ))}
                                                            </ol>
                                                        </div>
                                                    )}
                                                    {message.searched && message.sources?.length === 0 && (
                                                        <p className="text-muted-foreground mt-2 text-xs">{ta.noSources}</p>
                                                    )}
                                                    {message.truncated && (
                                                        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{ta.truncated}</p>
                                                    )}
                                                    <div className="text-muted-foreground mt-2 flex items-center gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 px-2 text-xs"
                                                            onClick={() => copy(message)}
                                                            aria-label={ta.copy}
                                                        >
                                                            {copiedId === message.id ? <Check /> : <Copy />}
                                                            <span className="hidden sm:inline">{copiedId === message.id ? ta.copied : ta.copy}</span>
                                                        </Button>
                                                        {index === messages.length - 1 &&
                                                            (!messages[index - 1]?.image || fullImages.current.has(messages[index - 1].id)) && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-8 px-2 text-xs"
                                                                    onClick={() => void regenerate()}
                                                                    disabled={sending || remaining <= 0}
                                                                    aria-label={ta.regenerate}
                                                                >
                                                                    <RotateCcw />
                                                                    <span className="hidden sm:inline">{ta.regenerate}</span>
                                                                </Button>
                                                            )}
                                                    </div>
                                                </div>
                                            </div>
                                        ),
                                    )}

                                    {sending && (
                                        <div className="text-muted-foreground flex items-center gap-3 text-sm">
                                            <WaterRipple size={36} />
                                            {activity === 'reading' ? ta.readingLink : activity === 'searching' ? ta.searching : ta.sending}
                                        </div>
                                    )}
                                    <div ref={endRef} />
                                </div>
                            </div>

                            <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-4">
                                {error && (
                                    <div
                                        role="alert"
                                        className="mb-2 flex gap-2 rounded-xl border border-red-600/20 bg-red-600/10 p-3 text-sm text-red-700 dark:text-red-400"
                                    >
                                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                        {error}
                                    </div>
                                )}
                                {composer}
                            </div>
                        </>
                    )}

                    {isEmpty && error && (
                        <div
                            role="alert"
                            className="mx-auto mb-4 flex w-full max-w-3xl gap-2 rounded-xl border border-red-600/20 bg-red-600/10 p-3 text-sm text-red-700 dark:text-red-400"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            {error}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
