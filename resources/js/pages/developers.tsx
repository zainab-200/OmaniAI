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
import { Info, KeyRound, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DevelopersProps {
    baseUrl: string;
    isLocal: boolean;
    aiConfigured: boolean;
    limits: { perMinute: number; daily: number; maxMessageChars: number; maxHistoryMessages: number; maxReplyTokens: number; maxKeys: number };
    usage: { remainingToday: number; keyCount: number };
}

type SectionId = 'quickstart' | 'auth' | 'chat' | 'usage' | 'errors' | 'limits' | 'security';

const SECTIONS: SectionId[] = ['quickstart', 'auth', 'chat', 'usage', 'errors', 'limits', 'security'];

function Section({ id, title, children }: { id: SectionId; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-24 space-y-4 border-t pt-10 first:border-t-0 first:pt-0">
            <h2 className="text-xl font-semibold">{title}</h2>
            {children}
        </section>
    );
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

export default function Developers({ baseUrl, isLocal, aiConfigured, limits, usage }: DevelopersProps) {
    const { t } = useLocale();
    const td = t.docs;
    const tc = td.examples;
    const [current, setCurrent] = useState<SectionId>('quickstart');

    const breadcrumbs: BreadcrumbItem[] = [{ title: td.pageTitle, href: '/developers' }];

    const examples = chatExamples(baseUrl);
    const exampleTabs = (Object.keys(examples) as ExampleLanguage[]).map((id) => ({ id, label: exampleLabels[id], code: examples[id] }));

    // Built and tested locally; stays "in testing" until it runs on a real server.
    const endpointStatus: ServiceStatus = 'testing';

    const navLabels: Record<SectionId, string> = {
        quickstart: td.quickstart.title,
        auth: td.auth.title,
        chat: 'POST /ai/chat',
        usage: 'GET /usage',
        errors: td.errors.title,
        limits: td.limits.title,
        security: td.security.title,
    };

    // Highlights the section being read in the side menu.
    // The current section is the last one whose heading has passed the top bar; at the very
    // bottom of the page it is the last section (short sections can't reach the top).
    useEffect(() => {
        const update = () => {
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
            if (atBottom) return setCurrent(SECTIONS[SECTIONS.length - 1]);

            let found: SectionId = SECTIONS[0];
            for (const id of SECTIONS) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= 120) found = id;
            }
            setCurrent(found);
        };

        update();
        window.addEventListener('scroll', update, { passive: true });
        return () => window.removeEventListener('scroll', update);
    }, []);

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

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={td.pageTitle} />

            <div className="mx-auto flex w-full max-w-6xl min-w-0 gap-10 p-4 md:p-8">
                {/* Side menu (large screens) */}
                <aside className="hidden w-52 shrink-0 lg:block">
                    <nav aria-label={td.onThisPage} className="sticky top-24 space-y-1">
                        <p className="text-muted-foreground mb-2 px-3 text-xs font-medium">{td.onThisPage}</p>
                        {SECTIONS.map((id) => (
                            <a
                                key={id}
                                href={`#${id}`}
                                aria-current={current === id ? 'location' : undefined}
                                className={cn(
                                    'block rounded-lg px-3 py-1.5 text-sm transition-colors',
                                    current === id ? 'bg-accent text-foreground font-medium' : 'text-muted-foreground hover:text-foreground',
                                    (id === 'chat' || id === 'usage') && 'font-mono text-[0.8125rem] rtl:text-right',
                                )}
                                dir={id === 'chat' || id === 'usage' ? 'ltr' : undefined}
                            >
                                {navLabels[id]}
                            </a>
                        ))}
                    </nav>
                </aside>

                <div className="min-w-0 flex-1 space-y-10">
                    {/* Header */}
                    <header className="space-y-5">
                        <div>
                            <h1 className="text-3xl font-semibold">{td.title}</h1>
                            <p className="text-muted-foreground mt-2">{td.description}</p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                            <div className="min-w-0">
                                <p className="text-muted-foreground mb-1.5 text-xs font-medium">{td.baseUrl.title}</p>
                                <CodeBlock code={baseUrl} copyLabel={tc.copy} copiedLabel={tc.copied} />
                            </div>
                            <Button asChild size="lg">
                                <Link href={route('api-keys.index')}>
                                    <KeyRound />
                                    {td.summary.manageKeys}
                                </Link>
                            </Button>
                        </div>

                        <p className="text-muted-foreground text-sm">
                            {format(td.summary.remaining, { count: usage.remainingToday, limit: limits.daily })} ·{' '}
                            {format(td.summary.keys, { count: usage.keyCount, max: limits.maxKeys })}
                        </p>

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

                        {/* Section links (small screens) */}
                        <nav aria-label={td.onThisPage} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
                            {SECTIONS.map((id) => (
                                <a
                                    key={id}
                                    href={`#${id}`}
                                    dir={id === 'chat' || id === 'usage' ? 'ltr' : undefined}
                                    className="bg-muted shrink-0 rounded-full px-3 py-1.5 text-xs whitespace-nowrap"
                                >
                                    {navLabels[id]}
                                </a>
                            ))}
                        </nav>
                    </header>

                    <Section id="quickstart" title={td.quickstart.title}>
                        <ol className="space-y-6">
                            {td.quickstart.steps.map((step, index) => (
                                <li key={step.title} className="flex gap-4">
                                    <span className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0 flex-1 space-y-3">
                                        <div>
                                            <p className="font-medium">{step.title}</p>
                                            <p className="text-muted-foreground mt-0.5 text-sm">{step.description}</p>
                                        </div>
                                        {index === 1 && <CodeBlock code={examples.curl} copyLabel={tc.copy} copiedLabel={tc.copied} />}
                                        {index === 2 && <CodeBlock code={chatResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Section>

                    <Section id="auth" title={td.auth.title}>
                        <p className="text-muted-foreground text-sm">{td.auth.description}</p>
                        <CodeBlock code="Authorization: Bearer YOUR_API_KEY" copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <p className="text-muted-foreground text-sm">{td.auth.note}</p>
                        <p className="text-muted-foreground text-sm">{tc.note}</p>
                    </Section>

                    <Section id="chat" title={td.endpoints.chat.title}>
                        <div className="flex flex-wrap items-center gap-3">
                            <Endpoint method="POST" path="/ai/chat" />
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <p className="text-muted-foreground text-sm">{td.endpoints.chat.description}</p>

                        <h3 className="pt-2 font-medium">{td.endpoints.fieldsTitle}</h3>
                        <Table head={fieldHead} rows={requestRows} />

                        <h3 className="pt-2 font-medium">{td.endpoints.request}</h3>
                        <CodeBlock code={examples.curl} tabs={exampleTabs} copyLabel={tc.copy} copiedLabel={tc.copied} />

                        <h3 className="pt-2 font-medium">{td.endpoints.response}</h3>
                        <CodeBlock code={chatResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <Table head={[td.endpoints.columns.field, td.endpoints.columns.type, td.endpoints.columns.description]} rows={responseRows} />
                    </Section>

                    <Section id="usage" title={td.endpoints.usage.title}>
                        <div className="flex flex-wrap items-center gap-3">
                            <Endpoint method="GET" path="/usage" />
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <p className="text-muted-foreground text-sm">{td.endpoints.usage.description}</p>
                        <h3 className="pt-2 font-medium">{td.endpoints.request}</h3>
                        <CodeBlock code={usageExample(baseUrl)} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <h3 className="pt-2 font-medium">{td.endpoints.response}</h3>
                        <CodeBlock code={usageResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                    </Section>

                    <Section id="errors" title={td.errors.title}>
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
                    </Section>

                    <Section id="limits" title={td.limits.title}>
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {limitTiles.map((tile) => (
                                <li key={tile.label} className="bg-card rounded-2xl border p-4">
                                    <p className="text-2xl font-semibold tabular-nums">{tile.value.toLocaleString()}</p>
                                    <p className="text-muted-foreground mt-1 text-xs">{tile.label}</p>
                                </li>
                            ))}
                        </ul>
                        <p className="text-muted-foreground text-sm">{td.limits.note}</p>
                    </Section>

                    <Section id="security" title={td.security.title}>
                        <ul className="space-y-3 text-sm">
                            {td.security.points.map((point) => (
                                <li key={point} className="flex gap-2.5">
                                    <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" />
                                    <span>{point}</span>
                                </li>
                            ))}
                        </ul>
                    </Section>
                </div>
            </div>
        </AppLayout>
    );
}
