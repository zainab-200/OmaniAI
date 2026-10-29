import { Button } from '@/components/ui/button';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

type Totals = { requests: number; errors: number; tokens: number; avg_latency_ms: number | null };

type Log = {
    id: number;
    created_at: string | null;
    channel: 'web' | 'api';
    api_key_id: number | null;
    api_key_name: string | null;
    task: 'chat' | 'summarize' | 'write';
    model: string;
    status: 'success' | 'error';
    error_type: string | null;
    prompt_tokens: number | null;
    completion_tokens: number | null;
    latency_ms: number | null;
};

type Paginated<T> = { data: T[]; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null };

interface UsageProps {
    logs: Paginated<Log>;
    filters: { channel: 'web' | 'api' | null; status: 'success' | 'error' | null };
    summary: { today: Totals; week: Totals };
}

export function SummaryCard({
    title,
    totals,
    labels,
}: {
    title: string;
    totals: Totals;
    labels: Record<'requests' | 'errors' | 'tokens' | 'avgLatency' | 'ms', string>;
}) {
    const items = [
        { label: labels.requests, value: totals.requests.toLocaleString('en') },
        { label: labels.errors, value: totals.errors.toLocaleString('en') },
        { label: labels.tokens, value: totals.tokens.toLocaleString('en') },
        {
            label: labels.avgLatency,
            value: totals.avg_latency_ms === null ? '—' : format(labels.ms, { value: totals.avg_latency_ms.toLocaleString('en') }),
        },
    ];

    return (
        <section className="bg-card rounded-2xl border p-5">
            <h2 className="font-semibold">{title}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((item) => (
                    <div key={item.label}>
                        <dt className="text-muted-foreground text-xs">{item.label}</dt>
                        <dd className="mt-0.5 text-lg font-semibold tabular-nums">{item.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

export default function Usage({ logs, filters, summary }: UsageProps) {
    const { t } = useLocale();
    const tu = t.usageLog;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t.docs.pageTitle, href: '/developers' },
        { title: tu.pageTitle, href: '/usage' },
    ];

    const setFilter = (key: 'channel' | 'status', value: string | null) => {
        const next = { ...filters, [key]: value };
        router.get(route('usage'), Object.fromEntries(Object.entries(next).filter(([, v]) => v)), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const FilterGroup = ({
        name,
        label,
        options,
    }: {
        name: 'channel' | 'status';
        label: string;
        options: { value: string | null; label: string }[];
    }) => (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-xs">{label}</span>
            <div role="group" aria-label={label} className="bg-muted inline-flex gap-1 rounded-lg p-1">
                {options.map((option) => (
                    <button
                        key={option.label}
                        type="button"
                        aria-pressed={filters[name] === option.value}
                        onClick={() => setFilter(name, option.value)}
                        className={cn(
                            'rounded-md px-2.5 py-1 text-xs transition-colors',
                            filters[name] === option.value ? 'bg-background font-medium shadow-xs' : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );

    const source = (log: Log) => (log.channel === 'api' ? tu.filters.api : tu.filters.web);
    const keyLabel = (log: Log) => (log.channel !== 'api' ? '—' : (log.api_key_name ?? format(tu.revokedKey, { id: log.api_key_id ?? '?' })));
    const result = (log: Log) => (
        <span
            className={cn(
                'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                log.status === 'success'
                    ? 'bg-green-600/10 text-green-700 ring-green-600/20 dark:text-green-400'
                    : 'bg-red-600/10 text-red-700 ring-red-600/20 dark:text-red-400',
            )}
        >
            {log.status === 'success' ? tu.success : <code dir="ltr">{log.error_type ?? 'error'}</code>}
        </span>
    );
    const tokens = (log: Log) => (log.prompt_tokens === null ? '—' : `${log.prompt_tokens} / ${log.completion_tokens ?? 0}`);
    const latency = (log: Log) => (log.latency_ms === null ? '—' : format(tu.ms, { value: log.latency_ms }));

    const labels = { requests: tu.requests, errors: tu.errors, tokens: tu.tokens, avgLatency: tu.avgLatency, ms: tu.ms };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={tu.pageTitle} />

            <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 p-4 md:p-6">
                <header>
                    <h1 className="text-2xl font-bold">{tu.title}</h1>
                    <p className="text-muted-foreground mt-1 text-sm">{tu.description}</p>
                </header>

                <div className="grid gap-4 lg:grid-cols-2">
                    <SummaryCard title={tu.today} totals={summary.today} labels={labels} />
                    <SummaryCard title={tu.week} totals={summary.week} labels={labels} />
                </div>

                <div className="flex flex-wrap gap-4">
                    <FilterGroup
                        name="channel"
                        label={tu.filters.channel}
                        options={[
                            { value: null, label: tu.filters.all },
                            { value: 'web', label: tu.filters.web },
                            { value: 'api', label: tu.filters.api },
                        ]}
                    />
                    <FilterGroup
                        name="status"
                        label={tu.filters.status}
                        options={[
                            { value: null, label: tu.filters.all },
                            { value: 'success', label: tu.filters.success },
                            { value: 'error', label: tu.filters.error },
                        ]}
                    />
                </div>

                {logs.data.length === 0 ? (
                    <p className="text-muted-foreground rounded-2xl border p-10 text-center">{tu.empty}</p>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto rounded-2xl border md:block">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-muted-foreground text-xs">
                                    <tr>
                                        {Object.values(tu.columns).map((column) => (
                                            <th key={column} className="px-4 py-3 text-start font-medium">
                                                {column}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {logs.data.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-3 whitespace-nowrap tabular-nums" dir="ltr">
                                                {log.created_at}
                                            </td>
                                            <td className="px-4 py-3">{source(log)}</td>
                                            <td className="text-muted-foreground px-4 py-3">{keyLabel(log)}</td>
                                            <td className="px-4 py-3">{tu.tasks[log.task] ?? log.task}</td>
                                            <td className="px-4 py-3">{result(log)}</td>
                                            <td className="px-4 py-3 tabular-nums" dir="ltr">
                                                {tokens(log)}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap tabular-nums">{latency(log)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <ul className="space-y-3 md:hidden">
                            {logs.data.map((log) => (
                                <li key={log.id} className="space-y-2 rounded-2xl border p-4 text-sm">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="tabular-nums" dir="ltr">
                                            {log.created_at}
                                        </span>
                                        {result(log)}
                                    </div>
                                    <p className="text-muted-foreground">
                                        {source(log)} · {tu.tasks[log.task] ?? log.task} · {keyLabel(log)}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {tu.columns.tokens}: <span dir="ltr">{tokens(log)}</span> · {latency(log)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                {logs.last_page > 1 && (
                    <nav className="flex items-center justify-between gap-3">
                        {logs.prev_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={logs.prev_page_url} preserveState>
                                    {tu.previous}
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        <span className="text-muted-foreground text-sm" dir="ltr">
                            {logs.current_page} / {logs.last_page}
                        </span>
                        {logs.next_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={logs.next_page_url} preserveState>
                                    {tu.next}
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}

                <p className="text-muted-foreground flex items-center gap-2 text-xs">
                    <ShieldCheck className="size-4" />
                    {tu.privacyNote}
                </p>
            </div>
        </AppLayout>
    );
}
