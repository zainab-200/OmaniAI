import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { SummaryCard } from '@/pages/usage';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

type Totals = { requests: number; errors: number; tokens: number; avg_latency_ms: number | null };

type Row = {
    user_id: number;
    name: string;
    email: string;
    requests: number;
    errors: number;
    api_requests: number;
    tokens: number;
    last_request_at: string | null;
};

type Paginated<T> = { data: T[]; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null };

interface AdminUsageProps {
    rows: Paginated<Row>;
    summary: { today: Totals; week: Totals };
}

export default function AdminUsage({ rows, summary }: AdminUsageProps) {
    const { t } = useLocale();
    const tu = t.usageLog;
    const ta = tu.admin;

    const breadcrumbs: BreadcrumbItem[] = [{ title: ta.pageTitle, href: '/admin/usage' }];
    const labels = { requests: tu.requests, errors: tu.errors, tokens: tu.tokens, avgLatency: tu.avgLatency, ms: tu.ms };
    const n = (value: number) => value.toLocaleString('en');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={ta.pageTitle} />

            <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 p-4 md:p-6">
                <header>
                    <h1 className="text-2xl font-bold">{ta.title}</h1>
                    <p className="text-muted-foreground mt-1 text-sm">{ta.description}</p>
                </header>

                <div className="grid gap-4 lg:grid-cols-2">
                    <SummaryCard title={tu.today} totals={summary.today} labels={labels} />
                    <SummaryCard title={tu.week} totals={summary.week} labels={labels} />
                </div>

                {rows.data.length === 0 ? (
                    <p className="text-muted-foreground rounded-2xl border p-10 text-center">{ta.empty}</p>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground text-xs">
                                <tr>
                                    {Object.values(ta.columns).map((column) => (
                                        <th key={column} className="px-4 py-3 text-start font-medium whitespace-nowrap">
                                            {column}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {rows.data.map((row) => (
                                    <tr key={row.user_id}>
                                        <td className="max-w-64 px-4 py-3">
                                            <div className="truncate font-medium">{row.name}</div>
                                            <div dir="ltr" className="text-muted-foreground truncate text-start text-xs">
                                                {row.email}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">{n(row.requests)}</td>
                                        <td className="px-4 py-3 tabular-nums">{n(row.api_requests)}</td>
                                        <td className="px-4 py-3 tabular-nums">{n(row.errors)}</td>
                                        <td className="px-4 py-3 tabular-nums">{n(row.tokens)}</td>
                                        <td className="text-muted-foreground px-4 py-3 whitespace-nowrap tabular-nums" dir="ltr">
                                            {row.last_request_at ?? '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {rows.last_page > 1 && (
                    <nav className="flex items-center justify-between gap-3">
                        {rows.prev_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={rows.prev_page_url}>{tu.previous}</Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        <span className="text-muted-foreground text-sm" dir="ltr">
                            {rows.current_page} / {rows.last_page}
                        </span>
                        {rows.next_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={rows.next_page_url}>{tu.next}</Link>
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
