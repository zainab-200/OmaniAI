import CodeBlock from '@/components/code-block';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { chatExamples, chatResponseExample, exampleLabels, type ExampleLanguage, usageExample, usageResponseExample } from '@/lib/api-examples';
import { groupItems, type ServiceStatus } from '@/lib/services';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, Info, KeyRound, ShieldCheck } from 'lucide-react';

interface DevelopersProps {
    baseUrl: string;
    isLocal: boolean;
    aiConfigured: boolean;
    limits: { perMinute: number; daily: number; maxMessageChars: number; maxHistoryMessages: number; maxReplyTokens: number; maxKeys: number };
    usage: { remainingToday: number; keyCount: number };
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-20 space-y-3">
            <h2 className="text-lg font-semibold">{title}</h2>
            {children}
        </section>
    );
}

export default function Developers({ baseUrl, isLocal, aiConfigured, limits, usage }: DevelopersProps) {
    const { t } = useLocale();
    const td = t.docs;
    const tc = td.examples;

    const breadcrumbs: BreadcrumbItem[] = [{ title: td.pageTitle, href: '/developers' }];

    const examples = chatExamples(baseUrl);
    const exampleTabs = (Object.keys(examples) as ExampleLanguage[]).map((id) => ({ id, label: exampleLabels[id], code: examples[id] }));

    // Planned API features: shown honestly with their real status and no code examples.
    const upcoming = [...groupItems('individuals', t), ...groupItems('businesses', t)].filter(
        (item) => item.status === 'soon' || item.status === 'planned',
    );

    // Built and tested locally; stays "in testing" until a real Kimi key test succeeds.
    const endpointStatus: ServiceStatus = 'testing';

    const [bannerBefore, bannerAfter = ''] = td.localBanner.body.split(':url');

    const fieldRows = [
        { field: 'message', type: 'string', required: true, description: format(td.endpoints.fields.message, { max: limits.maxMessageChars }) },
        { field: 'task', type: 'string', required: false, description: td.endpoints.fields.task },
        { field: 'history', type: 'array', required: false, description: format(td.endpoints.fields.history, { max: limits.maxHistoryMessages }) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={td.pageTitle} />

            <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-8 p-4 md:p-6">
                <header>
                    <h1 className="text-2xl font-bold">{td.title}</h1>
                    <p className="text-muted-foreground mt-1">{td.description}</p>
                </header>

                {isLocal && (
                    <div
                        role="note"
                        className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200"
                    >
                        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
                        <div>
                            <p className="font-semibold">{td.localBanner.title}</p>
                            <p className="mt-1">
                                {bannerBefore}
                                <code dir="ltr" className="rounded bg-amber-500/15 px-1">
                                    {baseUrl}
                                </code>
                                {bannerAfter}
                            </p>
                        </div>
                    </div>
                )}

                {!aiConfigured && (
                    <div role="note" className="bg-muted/50 flex gap-3 rounded-xl border p-4 text-sm">
                        <Info className="text-muted-foreground mt-0.5 size-5 shrink-0" />
                        <p>{td.aiNotConfigured}</p>
                    </div>
                )}

                {/* Account summary (real numbers) */}
                <div className="bg-card flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 text-sm">
                        <p className="font-semibold">{td.summary.title}</p>
                        <p className="text-muted-foreground">{format(td.summary.remaining, { count: usage.remainingToday, limit: limits.daily })}</p>
                        <p className="text-muted-foreground">{format(td.summary.keys, { count: usage.keyCount, max: limits.maxKeys })}</p>
                    </div>
                    <Button asChild>
                        <Link href={route('api-keys.index')}>
                            <KeyRound />
                            {td.summary.manageKeys}
                        </Link>
                    </Button>
                </div>

                <Section id="quickstart" title={td.quickstart.title}>
                    <ol className="grid gap-3 sm:grid-cols-3">
                        {td.quickstart.steps.map((step, index) => (
                            <li key={step.title} className="rounded-xl border p-4">
                                <span className="bg-primary text-primary-foreground inline-flex size-6 items-center justify-center rounded-full text-xs font-bold">
                                    {index + 1}
                                </span>
                                <p className="mt-2 font-medium">{step.title}</p>
                                <p className="text-muted-foreground mt-1 text-sm">{step.description}</p>
                            </li>
                        ))}
                    </ol>
                </Section>

                <Section id="base-url" title={td.baseUrl.title}>
                    <p className="text-muted-foreground text-sm">{td.baseUrl.description}</p>
                    <CodeBlock code={baseUrl} copyLabel={tc.copy} copiedLabel={tc.copied} />
                </Section>

                <Section id="auth" title={td.auth.title}>
                    <p className="text-muted-foreground text-sm">{td.auth.description}</p>
                    <CodeBlock code="Authorization: Bearer YOUR_API_KEY" copyLabel={tc.copy} copiedLabel={tc.copied} />
                    <p className="text-muted-foreground text-sm">{td.auth.note}</p>
                </Section>

                <Section id="endpoints" title={td.endpoints.title}>
                    {/* POST /ai/chat */}
                    <div className="space-y-4 rounded-2xl border p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <code dir="ltr" className="bg-primary/10 text-primary rounded px-2 py-0.5 text-sm font-semibold">
                                    POST /ai/chat
                                </code>
                                <span className="font-medium">{td.endpoints.chat.title}</span>
                            </div>
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <p className="text-muted-foreground text-sm">{td.endpoints.chat.description}</p>

                        <p className="text-sm font-medium">{td.endpoints.fieldsTitle}</p>
                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-muted-foreground text-xs">
                                    <tr>
                                        <th className="px-3 py-2 text-start font-medium">{td.endpoints.columns.field}</th>
                                        <th className="px-3 py-2 text-start font-medium">{td.endpoints.columns.type}</th>
                                        <th className="px-3 py-2 text-start font-medium">{td.endpoints.columns.required}</th>
                                        <th className="px-3 py-2 text-start font-medium">{td.endpoints.columns.description}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {fieldRows.map((row) => (
                                        <tr key={row.field}>
                                            <td className="px-3 py-2">
                                                <code dir="ltr">{row.field}</code>
                                            </td>
                                            <td className="text-muted-foreground px-3 py-2" dir="ltr">
                                                {row.type}
                                            </td>
                                            <td className="px-3 py-2">{row.required ? td.endpoints.yes : td.endpoints.no}</td>
                                            <td className="text-muted-foreground px-3 py-2">{row.description}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <p className="text-sm font-medium">{td.endpoints.request}</p>
                        <CodeBlock code={examples.curl} tabs={exampleTabs} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <p className="text-muted-foreground text-xs">{tc.note}</p>

                        <p className="text-sm font-medium">{td.endpoints.response}</p>
                        <CodeBlock code={chatResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                    </div>

                    {/* GET /usage */}
                    <div className="space-y-4 rounded-2xl border p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <code dir="ltr" className="bg-primary/10 text-primary rounded px-2 py-0.5 text-sm font-semibold">
                                    GET /usage
                                </code>
                                <span className="font-medium">{td.endpoints.usage.title}</span>
                            </div>
                            <StatusBadge status={endpointStatus} />
                        </div>
                        <p className="text-muted-foreground text-sm">{td.endpoints.usage.description}</p>
                        <CodeBlock code={usageExample(baseUrl)} copyLabel={tc.copy} copiedLabel={tc.copied} />
                        <CodeBlock code={usageResponseExample} copyLabel={tc.copy} copiedLabel={tc.copied} />
                    </div>
                </Section>

                <Section id="errors" title={td.errors.title}>
                    <p className="text-muted-foreground text-sm">{td.errors.description}</p>
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground text-xs">
                                <tr>
                                    <th className="px-3 py-2 text-start font-medium">{td.errors.columns.status}</th>
                                    <th className="px-3 py-2 text-start font-medium">{td.errors.columns.code}</th>
                                    <th className="px-3 py-2 text-start font-medium">{td.errors.columns.meaning}</th>
                                    <th className="px-3 py-2 text-start font-medium">{td.errors.columns.action}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {td.errors.rows.map((row) => (
                                    <tr key={row.code}>
                                        <td className="px-3 py-2 whitespace-nowrap" dir="ltr">
                                            {row.status}
                                        </td>
                                        <td className="px-3 py-2">
                                            <code dir="ltr">{row.code}</code>
                                        </td>
                                        <td className="text-muted-foreground px-3 py-2">{row.meaning}</td>
                                        <td className="text-muted-foreground px-3 py-2">{row.action}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Section>

                <Section id="limits" title={td.limits.title}>
                    <ul className="text-muted-foreground list-disc space-y-1 ps-5 text-sm">
                        <li>{format(td.limits.perMinute, { count: limits.perMinute })}</li>
                        <li>{format(td.limits.daily, { count: limits.daily })}</li>
                        <li>{format(td.limits.message, { count: limits.maxMessageChars })}</li>
                        <li>{format(td.limits.history, { count: limits.maxHistoryMessages })}</li>
                        <li>{format(td.limits.reply, { count: limits.maxReplyTokens })}</li>
                        <li>{format(td.limits.keys, { count: limits.maxKeys })}</li>
                    </ul>
                </Section>

                <Section id="security" title={td.security.title}>
                    <ul className="space-y-2 text-sm">
                        {td.security.points.map((point) => (
                            <li key={point} className="flex gap-2">
                                <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" />
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                </Section>

                <Section id="coming-soon" title={td.comingSoon.title}>
                    <p className="text-muted-foreground text-sm">{td.comingSoon.description}</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {upcoming.map((item) => {
                            const Icon = item.icon;
                            return (
                                <li key={item.key} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                                    <span className="flex items-center gap-2">
                                        <Icon className="text-muted-foreground size-4" />
                                        {item.title}
                                    </span>
                                    <StatusBadge status={item.status} />
                                </li>
                            );
                        })}
                    </ul>
                </Section>
            </div>
        </AppLayout>
    );
}
