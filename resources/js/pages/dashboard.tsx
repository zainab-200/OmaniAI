import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { groupItems, serviceGroupKeys, serviceGroups } from '@/lib/services';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { BadgeCheck, Info, Settings, ShieldCheck, Users } from 'lucide-react';

export default function Dashboard() {
    const { t } = useLocale();
    const { auth } = usePage<SharedData>().props;
    const user = auth.user;

    const breadcrumbs: BreadcrumbItem[] = [{ title: t.dashboard.pageTitle, href: '/dashboard' }];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t.dashboard.pageTitle} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Welcome + account */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <section className="bg-primary text-primary-foreground rounded-2xl p-6 lg:col-span-2">
                        <h1 className="text-2xl font-bold">{format(t.dashboard.welcome, { name: user.name })}</h1>
                        <p className="mt-2 opacity-90">{t.dashboard.subtitle}</p>
                    </section>

                    <section className="bg-card rounded-2xl border p-6">
                        <h2 className="font-semibold">{t.dashboard.account.title}</h2>
                        <dl className="mt-4 space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-muted-foreground">{t.dashboard.account.email}</dt>
                                <dd className="flex min-w-0 items-center gap-1.5">
                                    <span dir="ltr" className="truncate">
                                        {user.email}
                                    </span>
                                    <BadgeCheck className="size-4 shrink-0 text-green-600" aria-label={t.dashboard.account.verified} />
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-muted-foreground">{t.dashboard.account.role}</dt>
                                <dd className="flex items-center gap-1.5 font-medium">
                                    {auth.isAdmin && <ShieldCheck className="text-primary size-4" />}
                                    {t.dashboard.account.roles[user.role]}
                                </dd>
                            </div>
                        </dl>
                        <Button asChild variant="outline" size="sm" className="mt-5 w-full">
                            <Link href={route('profile.edit')}>
                                <Settings />
                                {t.dashboard.account.settings}
                            </Link>
                        </Button>
                    </section>
                </div>

                {/* Admin shortcut */}
                {auth.isAdmin && (
                    <section className="flex flex-col gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <Users className="size-5" />
                            </div>
                            <div>
                                <h2 className="font-semibold">{t.dashboard.admin.title}</h2>
                                <p className="text-muted-foreground text-sm">{t.dashboard.admin.description}</p>
                            </div>
                        </div>
                        <Button asChild>
                            <Link href={route('admin.users.index')}>{t.dashboard.admin.open}</Link>
                        </Button>
                    </section>
                )}

                {/* Tools by category */}
                <section>
                    <h2 className="text-lg font-semibold">{t.dashboard.tools.title}</h2>
                    <p className="text-muted-foreground mt-1 flex items-center gap-2 text-sm">
                        <Info className="size-4 shrink-0" />
                        {t.dashboard.tools.notice}
                    </p>

                    <div className="mt-4 grid gap-4 lg:grid-cols-3">
                        {serviceGroupKeys.map((groupKey) => {
                            const GroupIcon = serviceGroups[groupKey].icon;

                            return (
                                <div key={groupKey} className="bg-card rounded-2xl border p-5">
                                    <div className="flex items-center gap-2">
                                        <GroupIcon className="text-primary size-5" />
                                        <h3 className="font-semibold">{t.services.groups[groupKey].title}</h3>
                                    </div>

                                    <ul className="mt-4 divide-y">
                                        {groupItems(groupKey, t).map((item) => {
                                            const ItemIcon = item.icon;
                                            const content = (
                                                <>
                                                    <ItemIcon
                                                        className={cn('mt-0.5 size-4 shrink-0', item.href ? 'text-primary' : 'text-muted-foreground')}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className={cn('text-sm font-medium', item.href && 'group-hover:underline')}>
                                                                {item.title}
                                                            </span>
                                                            <StatusBadge status={item.status} />
                                                        </div>
                                                        <p className="text-muted-foreground mt-0.5 text-xs">{item.description}</p>
                                                    </div>
                                                </>
                                            );

                                            return (
                                                // Only tools that actually work have an href (see lib/services.ts); the rest are not links.
                                                <li key={item.key} aria-disabled={item.href ? undefined : true} className="py-3 first:pt-0 last:pb-0">
                                                    {item.href ? (
                                                        <Link href={item.href} className="group flex items-start gap-3">
                                                            {content}
                                                        </Link>
                                                    ) : (
                                                        <div className="flex items-start gap-3">{content}</div>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
