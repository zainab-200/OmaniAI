import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, useLocale } from '@/hooks/use-locale';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, CheckCircle2, Copy, KeyRound, LoaderCircle, ShieldAlert } from 'lucide-react';
import { FormEventHandler, useEffect, useState } from 'react';

type ApiKey = {
    id: number;
    name: string;
    last_four: string | null;
    created_at: string | null;
    last_used_at: string | null;
};

interface ApiKeysProps {
    keys: ApiKey[];
    maxKeys: number;
    newKey: string | null;
    endpoint: string;
    perMinute: number;
}

export default function ApiKeys({ keys, maxKeys, newKey, endpoint, perMinute }: ApiKeysProps) {
    const { t } = useLocale();
    const tk = t.settings.apiKeys;
    const { flash } = usePage<SharedData>().props;

    const breadcrumbs: BreadcrumbItem[] = [{ title: tk.pageTitle, href: '/settings/api-keys' }];

    const { data, setData, post, processing, errors, reset } = useForm({ name: '' });
    const [visibleKey, setVisibleKey] = useState<string | null>(newKey);
    const [copied, setCopied] = useState(false);
    const [toRevoke, setToRevoke] = useState<ApiKey | null>(null);
    const [revoking, setRevoking] = useState(false);

    // A freshly created key arrives once, as a prop of the create response.
    useEffect(() => {
        setVisibleKey(newKey);
        setCopied(false);
    }, [newKey]);

    const create: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('api-keys.store'), { preserveScroll: true, onSuccess: () => reset('name') });
    };

    const copyKey = async () => {
        if (!visibleKey) return;
        try {
            await navigator.clipboard.writeText(visibleKey);
            setCopied(true);
        } catch {
            // Clipboard can be blocked; the key is still visible to copy by hand.
        }
    };

    const revoke = () => {
        if (!toRevoke) return;
        router.delete(route('api-keys.destroy', toRevoke.id), {
            preserveScroll: true,
            onStart: () => setRevoking(true),
            onFinish: () => {
                setRevoking(false);
                setToRevoke(null);
            },
        });
    };

    const atLimit = keys.length >= maxKeys;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={tk.pageTitle} />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title={tk.title} description={tk.description} />

                    {flash.success && (
                        <div
                            role="status"
                            className="flex items-center gap-2 rounded-lg border border-green-600/20 bg-green-600/10 px-4 py-3 text-sm text-green-700 dark:text-green-400"
                        >
                            <CheckCircle2 className="size-4 shrink-0" />
                            {flash.success}
                        </div>
                    )}

                    {/* One-time display of a new key */}
                    {visibleKey && (
                        <div className="border-primary/30 bg-primary/5 space-y-3 rounded-xl border p-4">
                            <p className="font-medium">{tk.newKeyTitle}</p>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <code dir="ltr" className="bg-background flex-1 rounded-md border px-3 py-2 font-mono text-xs break-all select-all">
                                    {visibleKey}
                                </code>
                                <Button type="button" variant="outline" onClick={copyKey}>
                                    {copied ? <Check /> : <Copy />}
                                    {copied ? tk.copied : tk.copy}
                                </Button>
                            </div>
                            <p className="flex gap-2 text-sm text-amber-800 dark:text-amber-300">
                                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                                {tk.newKeyWarning}
                            </p>
                            <Button type="button" size="sm" onClick={() => setVisibleKey(null)}>
                                {tk.done}
                            </Button>
                        </div>
                    )}

                    {/* Create */}
                    <form onSubmit={create} className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium">{tk.createTitle}</h3>
                            <span className="text-muted-foreground text-xs">{format(tk.count, { count: keys.length, max: maxKeys })}</span>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="name">{tk.nameLabel}</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder={tk.namePlaceholder}
                                    maxLength={50}
                                    required
                                    disabled={atLimit}
                                />
                                <Button type="submit" disabled={processing || atLimit}>
                                    {processing && <LoaderCircle className="animate-spin" />}
                                    {tk.create}
                                </Button>
                            </div>
                            <InputError message={errors.name} />
                        </div>
                    </form>

                    {/* List */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-medium">{tk.listTitle}</h3>
                        {keys.length === 0 ? (
                            <p className="text-muted-foreground rounded-lg border p-4 text-sm">{tk.empty}</p>
                        ) : (
                            <ul className="divide-y rounded-lg border">
                                {keys.map((key) => (
                                    <li key={key.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <KeyRound className="text-primary mt-0.5 size-4 shrink-0" />
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate font-medium">{key.name}</span>
                                                    {key.last_four && (
                                                        <code className="bg-muted rounded px-1.5 py-0.5 text-xs" dir="ltr">
                                                            …{key.last_four}
                                                        </code>
                                                    )}
                                                </div>
                                                <p className="text-muted-foreground text-xs">
                                                    {key.created_at && format(tk.created, { date: key.created_at })} ·{' '}
                                                    {key.last_used_at ? format(tk.lastUsed, { date: key.last_used_at }) : tk.neverUsed}
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="self-start text-red-600 hover:text-red-700 sm:self-auto"
                                            onClick={() => setToRevoke(key)}
                                        >
                                            {tk.revoke}
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Endpoint + security */}
                    <div className="bg-muted/40 space-y-3 rounded-lg border p-4 text-sm">
                        <div>
                            <span className="text-muted-foreground">{tk.endpointLabel}: </span>
                            <code dir="ltr" className="text-xs">
                                POST {endpoint}
                            </code>
                        </div>
                        <p className="text-muted-foreground text-xs">{format(tk.limitsNote, { perMinute })}</p>
                        <div>
                            <p className="flex items-center gap-2 font-medium">
                                <ShieldAlert className="size-4" />
                                {tk.securityTitle}
                            </p>
                            <ul className="text-muted-foreground mt-2 list-disc space-y-1 ps-5 text-xs">
                                {tk.securityPoints.map((point) => (
                                    <li key={point}>{point}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </SettingsLayout>

            <Dialog open={toRevoke !== null} onOpenChange={(open) => !open && !revoking && setToRevoke(null)}>
                <DialogContent>
                    <DialogTitle>{toRevoke && format(tk.revokeTitle, { name: toRevoke.name })}</DialogTitle>
                    <DialogDescription>{tk.revokeDescription}</DialogDescription>
                    <DialogFooter>
                        <Button variant="secondary" onClick={() => setToRevoke(null)} disabled={revoking}>
                            {tk.cancel}
                        </Button>
                        <Button variant="destructive" onClick={revoke} disabled={revoking}>
                            {revoking && <LoaderCircle className="animate-spin" />}
                            {tk.revoke}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
