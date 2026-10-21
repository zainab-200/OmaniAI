import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CheckCircle2, LoaderCircle, Search, ShieldCheck } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type Role = 'user' | 'admin';

type AdminUser = {
    id: number;
    name: string;
    email: string;
    role: Role;
    email_verified: boolean;
    suspended: boolean;
    created_at: string | null;
};

type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type PendingAction = { type: 'suspend' | 'activate'; user: AdminUser } | { type: 'role'; user: AdminUser; role: Role };

interface UsersPageProps {
    users: Paginated<AdminUser>;
    filters: { search: string };
}

function Pill({ tone, children }: { tone: 'green' | 'red' | 'muted' | 'primary'; children: React.ReactNode }) {
    const tones = {
        green: 'bg-green-600/10 text-green-700 ring-green-600/20 dark:text-green-400',
        red: 'bg-red-600/10 text-red-700 ring-red-600/20 dark:text-red-400',
        muted: 'bg-muted text-muted-foreground ring-border',
        primary: 'bg-primary/10 text-primary ring-primary/20',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                tones[tone],
            )}
        >
            {children}
        </span>
    );
}

export default function AdminUsers({ users, filters }: UsersPageProps) {
    const { t } = useLocale();
    const { auth, flash } = usePage<SharedData>().props;
    const tu = t.admin.users;

    const [search, setSearch] = useState(filters.search);
    const [pending, setPending] = useState<PendingAction | null>(null);
    const [processing, setProcessing] = useState(false);

    const breadcrumbs: BreadcrumbItem[] = [{ title: tu.pageTitle, href: '/admin/users' }];

    const submitSearch: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(route('admin.users.index'), search ? { search } : {}, { preserveState: true, replace: true });
    };

    const clearSearch = () => {
        setSearch('');
        router.get(route('admin.users.index'), {}, { preserveState: true, replace: true });
    };

    const confirmPending = () => {
        if (!pending) return;

        const options = {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setPending(null);
            },
        };

        if (pending.type === 'role') {
            router.patch(route('admin.users.role', pending.user.id), { role: pending.role }, options);
        } else {
            router.patch(route(pending.type === 'suspend' ? 'admin.users.suspend' : 'admin.users.activate', pending.user.id), {}, options);
        }
    };

    const roleLabel = (role: Role) => t.dashboard.account.roles[role];
    const otherRole = (role: Role): Role => (role === 'admin' ? 'user' : 'admin');

    const dialogText = (() => {
        if (!pending) return { title: '', description: '' };
        const name = pending.user.name;
        if (pending.type === 'suspend') return { title: format(tu.confirm.suspendTitle, { name }), description: tu.confirm.suspendDescription };
        if (pending.type !== 'role') return { title: format(tu.confirm.activateTitle, { name }), description: tu.confirm.activateDescription };
        return {
            title: format(tu.confirm.roleTitle, { name, role: roleLabel(pending.role) }),
            description: pending.role === 'admin' ? tu.confirm.roleToAdmin : tu.confirm.roleToUser,
        };
    })();

    const renderActions = (user: AdminUser) => {
        if (user.id === auth.user.id) {
            return <span className="text-muted-foreground text-xs">{tu.selfNote}</span>;
        }

        return (
            <div className="flex flex-wrap gap-2">
                {user.suspended ? (
                    <Button size="sm" variant="outline" onClick={() => setPending({ type: 'activate', user })}>
                        {tu.activate}
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => setPending({ type: 'suspend', user })}
                    >
                        {tu.suspend}
                    </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setPending({ type: 'role', user, role: otherRole(user.role) })}>
                    {tu.changeRole}
                </Button>
            </div>
        );
    };

    const renderRole = (user: AdminUser) => (
        <Pill tone={user.role === 'admin' ? 'primary' : 'muted'}>
            {user.role === 'admin' && <ShieldCheck className="size-3" />}
            {roleLabel(user.role)}
        </Pill>
    );

    const renderStatus = (user: AdminUser) => <Pill tone={user.suspended ? 'red' : 'green'}>{user.suspended ? tu.suspended : tu.active}</Pill>;

    const renderVerified = (user: AdminUser) => (
        <Pill tone={user.email_verified ? 'green' : 'muted'}>{user.email_verified ? tu.verified : tu.unverified}</Pill>
    );

    const renderName = (user: AdminUser) => (
        <div className="min-w-0">
            <div className="flex items-center gap-2 font-medium">
                <span className="truncate">{user.name}</span>
                {user.id === auth.user.id && <Pill tone="primary">{tu.you}</Pill>}
            </div>
            <div dir="ltr" className="text-muted-foreground truncate text-start text-xs">
                {user.email}
            </div>
        </div>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={tu.pageTitle} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <HeadingSmall title={tu.title} description={tu.description} />

                {flash.success && (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border border-green-600/20 bg-green-600/10 px-4 py-3 text-sm text-green-700 dark:text-green-400"
                    >
                        <CheckCircle2 className="size-4 shrink-0" />
                        {flash.success}
                    </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <form onSubmit={submitSearch} className="flex w-full max-w-md gap-2" role="search">
                        <div className="relative flex-1">
                            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
                            <Input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={tu.searchPlaceholder}
                                aria-label={tu.searchPlaceholder}
                                maxLength={100}
                                className="ps-9"
                            />
                        </div>
                        <Button type="submit" variant="secondary">
                            {tu.search}
                        </Button>
                        {filters.search && (
                            <Button type="button" variant="ghost" onClick={clearSearch}>
                                {tu.clear}
                            </Button>
                        )}
                    </form>
                    <p className="text-muted-foreground text-sm">{format(tu.total, { count: users.total })}</p>
                </div>

                {users.data.length === 0 ? (
                    <p className="text-muted-foreground rounded-2xl border p-10 text-center">{tu.empty}</p>
                ) : (
                    <>
                        {/* Desktop / tablet: table */}
                        <div className="hidden overflow-x-auto rounded-2xl border md:block">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-muted-foreground text-start text-xs">
                                    <tr>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.user}</th>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.role}</th>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.status}</th>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.verified}</th>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.joined}</th>
                                        <th className="px-4 py-3 text-start font-medium">{tu.columns.actions}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {users.data.map((user) => (
                                        <tr key={user.id} className={cn(user.suspended && 'bg-red-600/[0.03]')}>
                                            <td className="max-w-64 px-4 py-3">{renderName(user)}</td>
                                            <td className="px-4 py-3">{renderRole(user)}</td>
                                            <td className="px-4 py-3">{renderStatus(user)}</td>
                                            <td className="px-4 py-3">{renderVerified(user)}</td>
                                            <td className="text-muted-foreground px-4 py-3 whitespace-nowrap" dir="ltr">
                                                {user.created_at}
                                            </td>
                                            <td className="px-4 py-3">{renderActions(user)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile: cards */}
                        <ul className="space-y-3 md:hidden">
                            {users.data.map((user) => (
                                <li key={user.id} className="space-y-3 rounded-2xl border p-4">
                                    {renderName(user)}
                                    <div className="flex flex-wrap gap-2">
                                        {renderRole(user)}
                                        {renderStatus(user)}
                                        {renderVerified(user)}
                                    </div>
                                    {renderActions(user)}
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                {users.last_page > 1 && (
                    <nav className="flex items-center justify-between gap-3">
                        {users.prev_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={users.prev_page_url} preserveState>
                                    {tu.previous}
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        <span className="text-muted-foreground text-sm" dir="ltr">
                            {users.current_page} / {users.last_page}
                        </span>
                        {users.next_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={users.next_page_url} preserveState>
                                    {tu.next}
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}
            </div>

            <Dialog open={pending !== null} onOpenChange={(open) => !open && !processing && setPending(null)}>
                <DialogContent>
                    <DialogTitle>{dialogText.title}</DialogTitle>
                    <DialogDescription>{dialogText.description}</DialogDescription>
                    <DialogFooter>
                        <Button variant="secondary" onClick={() => setPending(null)} disabled={processing}>
                            {tu.confirm.cancel}
                        </Button>
                        <Button variant={pending?.type === 'suspend' ? 'destructive' : 'default'} onClick={confirmPending} disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            {tu.confirm.confirm}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
