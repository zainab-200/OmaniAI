import AppLogoIcon from '@/components/app-logo-icon';
import CodeBlock from '@/components/code-block';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { chatExamples, chatResponseExample, exampleLabels, type ExampleLanguage, usageExample, usageResponseExample } from '@/lib/api-examples';
import { type ServiceStatus } from '@/lib/services';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Activity, ArrowLeft, ChevronDown, Copy, Info, KeyRound, MessageSquareText, Plus, Server, ShieldCheck, Smartphone } from 'lucide-react';

interface DevelopersProps {
    baseUrl: string;
    isLocal: boolean;
    aiConfigured: boolean;
    limits: { perMinute: number; daily: number; maxMessageChars: number; maxHistoryMessages: number; maxReplyTokens: number; maxKeys: number };
    usage: { remainingToday: number; keyCount: number };
}

function Endpoint({ method, path }: { method: 'GET' | 'POST'; path: string }) {
    return (
        <div dir="ltr" className="bg-muted inline-flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-sm">
            <span className={cn('font-bold', method === 'POST' ? 'text-primary' : 'text-green-600 dark:text-green-400')}>{method}</span>
            <span>{path}</span>
        </div>
    );
}

/** Simple table: first column is code, the rest plain text. */
function Table({ head, rows }: { head: string[]; rows: { key: string; cells: React.ReactNode[] }[] }) {
    return (
        <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
                <thead className="bg-muted/60 text-muted-foreground text-xs">
                    <tr>
                        {head.map((h) => (
                            <th key={h} className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {rows.map((row) => (
                        <tr key={row.key} className="align-top">
                            {row.cells.map((cell, i) => (
                                <td key={i} className={cn('px-3 py-2.5', i > 0 && 'text-muted-foreground')}>
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const Code = ({ children }: { children: React.ReactNode }) => (
    <code dir="ltr" className="bg-muted rounded-md px-1.5 py-0.5 font-mono text-[0.8125rem] whitespace-nowrap">
        {children}
    </code>
);

/** A technical section that stays folded until the reader opens it. */
function Details({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
    return (
        <details data-reveal="rise" className="group bg-card rounded-2xl border">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 select-none [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                    <p className="font-medium">{title}</p>
                    {hint && <p className="text-muted-foreground mt-0.5 text-sm">{hint}</p>}
                </div>
                <ChevronDown className="text-muted-foreground size-5 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t p-4">{children}</div>
        </details>
    );
}

/** Small drawn "screens" that show what each step looks like on the site. */
function Picture({ step, labels }: { step: number; labels: Record<string, string> }) {
    const frame = 'bg-muted/50 flex h-36 items-center justify-center rounded-xl border p-4';
    const fake = 'bg-card rounded-lg border shadow-sm';

    if (step === 0) {
        return (
            <div className={frame} aria-hidden="true">
                <div className={cn(fake, 'w-full max-w-60 space-y-2 p-3')}>
                    <p className="text-xs font-medium">{labels.keysPage}</p>
                    <div className="bg-muted h-7 rounded-md" />
                    <div className="bg-sunset ring-primary/30 flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-white ring-4">
                        <Plus className="size-3.5" />
                        {labels.createKey}
                    </div>
                </div>
            </div>
        );
    }

    if (step === 1) {
        return (
            <div className={frame} aria-hidden="true">
                <div className={cn(fake, 'w-full max-w-60 space-y-2 p-3')}>
                    <div dir="ltr" className="bg-muted flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-mono text-xs">
                        <span className="truncate">omni_xxxxxxxx…</span>
                        <span className="bg-sunset ring-primary/30 flex size-6 items-center justify-center rounded-md text-white ring-4">
                            <Copy className="size-3" />
                        </span>
                    </div>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400">{labels.shownOnce}</p>
                </div>
            </div>
        );
    }

    if (step === 2) {
        return (
            <div className={frame} aria-hidden="true">
                <div className={cn(fake, 'flex w-full max-w-60 items-center gap-3 p-3')}>
                    <Server className="text-primary size-8 shrink-0" />
                    <div dir="ltr" className="bg-muted min-w-0 flex-1 truncate rounded-md px-2 py-1.5 font-mono text-[11px]">
                        OMANIAI_API_KEY=omni_…
                    </div>
                </div>
            </div>
        );
    }

    if (step === 3) {
        return (
            <div className={frame} aria-hidden="true">
                <div className="w-full max-w-60 space-y-2">
                    <div className="bg-sunset ms-auto w-fit rounded-2xl px-3 py-1.5 text-xs text-white">{labels.question}</div>
                    <div className={cn(fake, 'flex w-fit items-center gap-1.5 px-3 py-1.5 text-xs')}>
                        <AppLogoIcon className="text-primary size-3.5 fill-current" />
                        {labels.answer}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={frame} aria-hidden="true">
            <div className={cn(fake, 'w-full max-w-60 space-y-2 p-3')}>
                <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{labels.usagePage}</span>
                    <span className="text-muted-foreground">1 / 100</span>
                </div>
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                    <div className="bg-primary h-full w-[8%] rounded-full" />
                </div>
                <div className="bg-muted h-5 rounded-md" />
            </div>
        </div>
    );
}

export default function Developers({ baseUrl, isLocal, aiConfigured, limits, usage }: DevelopersProps) {
    const { t, dir } = useLocale();
    const td = t.docs;
    const tc = td.examples;
    const tg = td.guide;

    const breadcrumbs: BreadcrumbItem[] = [{ title: td.pageTitle, href: '/developers' }];

    const examples = chatExamples(baseUrl);
    const exampleTabs = (Object.keys(examples) as ExampleLanguage[]).map((id) => ({ id, label: exampleLabels[id], code: examples[id] }));

    // Built and tested locally; stays "in testing" until it runs on a real server.
    const endpointStatus: ServiceStatus = 'testing';

    const fieldHead = [td.endpoints.columns.field, td.endpoints.columns.type, td.endpoints.columns.required, td.endpoints.columns.description];

    const requestRows = [
        {
            key: 'message',
            cells: [<Code>message</Code>, 'string', td.endpoints.yes, format(td.endpoints.fields.message, { max: limits.maxMessageChars })],
        },
        { key: 'task', cells: [<Code>task</Code>, 'string', td.endpoints.no, td.endpoints.fields.task] },
        {
            key: 'history',
            cells: [<Code>history</Code>, 'array', td.endpoints.no, format(td.endpoints.fields.history, { max: limits.maxHistoryMessages })],
        },
    ];

    const responseRows = td.endpoints.responseFields.map((row) => ({
        key: row.field,
        cells: [<Code>{row.field}</Code>, row.type, row.description],
    }));

    const limitTiles = [
        { value: limits.perMinute, label: td.limits.labels.perMinute },
        { value: limits.daily, label: td.limits.labels.daily },
        { value: limits.maxMessageChars, label: td.limits.labels.message },
        { value: limits.maxHistoryMessages, label: td.limits.labels.history },
        { value: limits.maxReplyTokens, label: td.limits.labels.reply },
        { value: limits.maxKeys, label: td.limits.labels.keys },
    ];

    // The arrow in the diagram points in the reading direction.
    const Arrow = () => <ArrowLeft className={cn('text-muted-foreground size-5 shrink-0', dir === 'ltr' && 'rotate-180')} />;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={td.pageTitle} />

            <div className="mx-auto w-full max-w-3xl min-w-0 space-y-12 p-4 md:p-8">
                {/* 1. What is this? */}
                <header className="space-y-6">
                    <div>
                        <h1 className="anim-rise text-3xl font-semibold">{td.title}</h1>
                        <p className="text-muted-foreground mt-2 text-lg">{td.intro.lead}</p>
                    </div>

                    <div style={{ '--i': 1 } as React.CSSProperties} className="anim-rise bg-card space-y-5 rounded-3xl border p-5 sm:p-6">
                        <h2 className="text-lg font-semibold">{td.intro.title}</h2>
                        <p className="text-muted-foreground leading-relaxed">{td.intro.body}</p>

                        {/* Diagram: your app → OmaniAI → the reply */}
                        <div className="flex items-center justify-between gap-2 sm:gap-4" role="img" aria-label={td.intro.diagramLabel}>
                            <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                                <div className="bg-muted flex size-12 items-center justify-center rounded-2xl">
                                    <Smartphone style={{ '--i': 0 } as React.CSSProperties} className="icon-float size-6" />
                                </div>
                                <span className="text-xs font-medium">{td.intro.diagram.app}</span>
                            </div>
                            <Arrow />
                            <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                                <div className="anim-glow bg-sunset flex size-12 items-center justify-center rounded-2xl text-white shadow-sm">
                                    <AppLogoIcon style={{ '--i': 1 } as React.CSSProperties} className="icon-float size-7 fill-current" />
                                </div>
                                <span className="text-xs font-medium">OmaniAI</span>
                            </div>
                            <Arrow />
                            <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                                <div className="bg-muted flex size-12 items-center justify-center rounded-2xl">
                                    <MessageSquareText style={{ '--i': 2 } as React.CSSProperties} className="icon-float size-6" />
                                </div>
                                <span className="text-xs font-medium">{td.intro.diagram.reply}</span>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-sm font-medium">{td.intro.examplesTitle}</p>
                            <ul className="text-muted-foreground grid gap-1.5 text-sm sm:grid-cols-2">
                                {td.intro.examples.map((example) => (
                                    <li key={example} className="flex gap-2">
                                        <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" />
                                        {example}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {(isLocal || !aiConfigured) && (
                        <div role="note" className="bg-muted/60 text-muted-foreground space-y-1 rounded-xl px-4 py-3 text-sm">
                            {isLocal && (
                                <p className="flex gap-2">
                                    <Info className="mt-0.5 size-4 shrink-0" />
                                    <span>{td.localNote}</span>
                                </p>
                            )}
                            {!aiConfigured && (
                                <p className="flex gap-2">
                                    <Info className="mt-0.5 size-4 shrink-0" />
                                    <span>{td.aiNotConfigured}</span>
                                </p>
                            )}
                        </div>
                    )}
                </header>

                {/* 2. Step by step, with pictures */}
                <section className="space-y-6">
                    <div>
                        <h2 className="text-2xl font-semibold">{tg.title}</h2>
                        <p className="text-muted-foreground mt-1">{tg.subtitle}</p>
                    </div>

                    <ol className="space-y-4">
                        {tg.steps.map((step, index) => (
                            <li
                                key={step.title}
                                data-reveal="train"
                                style={{ '--i': index } as React.CSSProperties}
                                className="card-lift bg-card grid gap-4 rounded-3xl border p-5 sm:grid-cols-[1fr_15rem] sm:items-center"
                            >
                                <div className="flex gap-4">
                                    <span className="bg-sunset flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0 space-y-2">
                                        <p className="font-semibold">{step.title}</p>
                                        <p className="text-muted-foreground text-sm leading-relaxed">{step.description}</p>

                                        {index === 0 && (
                                            <Button asChild size="sm" className="mt-1">
                                                <Link href={route('api-keys.index')}>
                                                    <KeyRound />
                                                    {tg.openKeys}
                                                </Link>
                                            </Button>
                                        )}
                                        {index === 0 && (
                                            <p className="text-muted-foreground text-xs">
                                                {format(td.summary.keys, { count: usage.keyCount, max: limits.maxKeys })}
                                            </p>
                                        )}
                                        {index === 4 && (
                                            <Button asChild size="sm" variant="outline" className="mt-1">
                                                <Link href={route('usage')}>
                                                    <Activity />
                                                    {tg.openUsage}
                                                </Link>
                                            </Button>
                                        )}
                                        {index === 4 && (
                                            <p className="text-muted-foreground text-xs">
                                                {format(td.summary.remaining, { count: usage.remainingToday, limit: limits.daily })}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <Picture step={index} labels={tg.picture} />
                            </li>
                        ))}
                    </ol>
                </section>

                {/* 3. Technical details for the programmer, folded */}
                <section className="space-y-4">
                    <div>
                        <h2 className="text-2xl font-semibold">{td.details.title}</h2>
                        <p className="text-muted-foreground mt-1">{td.details.subtitle}</p>
                    </div>

                    <Details title={td.details.connect} hint={td.details.connectHint}>
                        <p className="text-muted-foreground text-sm">{td.baseUrl.description}</p>
                        <CodeBlock code={baseUrl} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <p className="text-muted-foreground text-sm">{td.auth.description}</p>
                        <CodeBlock code="Authorization: Bearer YOUR_API_KEY" copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <p className="text-muted-foreground text-sm">{td.auth.note}</p>
                    </Details>

                    <Details title={td.details.chat} hint={td.endpoints.chat.description}>
                        <div className="flex flex-wrap items-center gap-3">
                            <Endpoint method="POST" path="/ai/chat" />
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <h3 className="font-medium">{td.endpoints.request}</h3>
                        <CodeBlock code={examples.curl} tabs={exampleTabs} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <p className="text-muted-foreground text-xs">{tc.note}</p>
                        <h3 className="font-medium">{td.endpoints.fieldsTitle}</h3>
                        <Table head={fieldHead} rows={requestRows} />
                        <h3 className="font-medium">{td.endpoints.response}</h3>
                        <CodeBlock code={chatResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <Table head={[td.endpoints.columns.field, td.endpoints.columns.type, td.endpoints.columns.description]} rows={responseRows} />
                    </Details>

                    <Details title={td.details.usage} hint={td.endpoints.usage.description}>
                        <div className="flex flex-wrap items-center gap-3">
                            <Endpoint method="GET" path="/usage" />
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <h3 className="font-medium">{td.endpoints.request}</h3>
                        <CodeBlock code={usageExample(baseUrl)} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <h3 className="font-medium">{td.endpoints.response}</h3>
                        <CodeBlock code={usageResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                    </Details>

                    <Details title={td.errors.title} hint={td.details.errorsHint}>
                        <p className="text-muted-foreground text-sm">{td.errors.description}</p>
                        <CodeBlock code={td.errors.example} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <Table
                            head={[td.errors.columns.status, td.errors.columns.code, td.errors.columns.meaning, td.errors.columns.action]}
                            rows={td.errors.rows.map((row) => ({
                                key: row.status + row.code,
                                cells: [
                                    <span dir="ltr" className="font-mono whitespace-nowrap">
                                        {row.status}
                                    </span>,
                                    <Code>{row.code}</Code>,
                                    row.meaning,
                                    row.action,
                                ],
                            }))}
                        />
                    </Details>

                    <Details title={td.limits.title} hint={td.details.limitsHint}>
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {limitTiles.map((tile) => (
                                <li key={tile.label} className="bg-muted/50 rounded-2xl p-4">
                                    <p className="text-2xl font-semibold tabular-nums">{tile.value.toLocaleString()}</p>
                                    <p className="text-muted-foreground mt-1 text-xs">{tile.label}</p>
                                </li>
                            ))}
                        </ul>
                        <p className="text-muted-foreground text-sm">{td.limits.note}</p>
                    </Details>

                    <Details title={td.security.title} hint={td.details.securityHint}>
                        <ul className="space-y-3 text-sm">
                            {td.security.points.map((point) => (
                                <li key={point} className="flex gap-2.5">
                                    <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" />
                                    <span>{point}</span>
                                </li>
                            ))}
                        </ul>
                    </Details>
                </section>
            </div>
        </AppLayout>
    );
}
