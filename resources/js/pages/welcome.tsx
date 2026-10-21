import AppLogoIcon from '@/components/app-logo-icon';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';
import { type Messages } from '@/i18n/en';
import { cn } from '@/lib/utils';
import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Building2,
    Clapperboard,
    Code2,
    FileText,
    Gauge,
    ImageIcon,
    KeyRound,
    LayoutGrid,
    Lock,
    type LucideIcon,
    MessageSquareText,
    Plug,
    ShieldCheck,
    Sparkles,
    User,
    UserPlus,
    Workflow,
} from 'lucide-react';

// The real state of each service. Update this as features ship — never mark something
// "available" before it actually works.
type Status = keyof Messages['status'];

type Groups = Messages['services']['groups'];

const serviceGroups: {
    [G in keyof Groups]: { icon: LucideIcon; items: { [I in keyof Groups[G]['items']]: { icon: LucideIcon; status: Status } } };
} = {
    individuals: {
        icon: User,
        items: {
            textAssistant: { icon: MessageSquareText, status: 'inDevelopment' },
            documents: { icon: FileText, status: 'soon' },
            images: { icon: ImageIcon, status: 'planned' },
            video: { icon: Clapperboard, status: 'planned' },
        },
    },
    businesses: {
        icon: Building2,
        items: {
            dataAnalysis: { icon: BarChart3, status: 'soon' },
            integration: { icon: Plug, status: 'inDevelopment' },
            automation: { icon: Workflow, status: 'planned' },
        },
    },
    developers: {
        icon: Code2,
        items: {
            restApi: { icon: Code2, status: 'inDevelopment' },
            apiKeys: { icon: KeyRound, status: 'inDevelopment' },
            usage: { icon: Activity, status: 'inDevelopment' },
        },
    },
};

const statusStyles: Record<Status, string> = {
    inDevelopment: 'bg-primary/10 text-primary ring-primary/20',
    soon: 'bg-gold/10 text-gold ring-gold/25',
    planned: 'bg-muted text-muted-foreground ring-border',
};

const stepIcons = [UserPlus, LayoutGrid, Sparkles];
const securityIcons = [Lock, ShieldCheck, Gauge];

const curlExample = `curl -X POST "$OMANIAI_URL/api/v1/ai/chat" \\
  -H "Authorization: Bearer $OMANIAI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Summarize this text..."}'`;

function StatusBadge({ status, label }: { status: Status; label: string }) {
    return (
        <span
            className={cn('inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', statusStyles[status])}
        >
            {label}
        </span>
    );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
            {subtitle && <p className="text-muted-foreground mt-4 text-lg">{subtitle}</p>}
        </div>
    );
}

export default function Welcome() {
    const { t } = useLocale();

    return (
        <>
            <Head title={t.meta.homeTitle} />

            <div className="bg-background text-foreground flex min-h-screen flex-col">
                <SiteHeader />

                <main className="flex-1">
                    {/* Hero */}
                    <section className="relative overflow-hidden">
                        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0 -z-10">
                            <AppLogoIcon className="text-primary/5 absolute -bottom-24 -left-20 size-96 fill-current" />
                        </div>

                        <div className="mx-auto max-w-4xl px-4 pt-20 pb-24 text-center sm:px-6 sm:pt-28 sm:pb-32">
                            <span className="bg-background/70 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm">
                                <span className="bg-gold size-2 rounded-full" />
                                {t.hero.badge}
                            </span>

                            <h1 className="mt-8 text-4xl leading-tight font-bold tracking-tight text-balance sm:text-6xl sm:leading-tight">
                                {t.hero.titleStart} <span className="text-primary">{t.hero.titleHighlight}</span>
                            </h1>

                            <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty sm:text-xl">
                                {t.hero.subtitle}
                            </p>

                            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                                <Button asChild size="lg" className="w-full sm:w-auto">
                                    <Link href={route('register')}>{t.hero.ctaPrimary}</Link>
                                </Button>
                                <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                                    <a href="#developers">
                                        <Code2 />
                                        {t.hero.ctaSecondary}
                                    </a>
                                </Button>
                            </div>

                            <p className="text-muted-foreground mt-6 text-sm">{t.hero.note}</p>
                        </div>
                    </section>

                    {/* Services */}
                    <section id="services" className="bg-sand scroll-mt-16 py-20 sm:py-28">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6">
                            <SectionHeading title={t.services.title} subtitle={t.services.subtitle} />

                            <div className="grid gap-6 lg:grid-cols-3">
                                {(Object.keys(serviceGroups) as (keyof Groups)[]).map((groupKey) => {
                                    const group = serviceGroups[groupKey];
                                    const text = t.services.groups[groupKey];
                                    const GroupIcon = group.icon;
                                    const items = Object.entries(group.items) as [string, { icon: LucideIcon; status: Status }][];

                                    return (
                                        <div key={groupKey} className="bg-card flex flex-col rounded-2xl border p-6 shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-lg">
                                                    <GroupIcon className="size-5" />
                                                </div>
                                                <h3 className="text-xl font-semibold">{text.title}</h3>
                                            </div>
                                            <p className="text-muted-foreground mt-3 text-sm">{text.description}</p>

                                            <ul className="mt-6 space-y-4">
                                                {items.map(([itemKey, item]) => {
                                                    const itemText = (text.items as Record<string, { title: string; description: string }>)[itemKey];
                                                    const ItemIcon = item.icon;

                                                    return (
                                                        <li key={itemKey} className="flex gap-3">
                                                            <ItemIcon className="text-primary mt-0.5 size-5 shrink-0" />
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                                    <span className="font-medium">{itemText.title}</span>
                                                                    <StatusBadge status={item.status} label={t.status[item.status]} />
                                                                </div>
                                                                <p className="text-muted-foreground mt-1 text-sm">{itemText.description}</p>
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* How it works */}
                    <section id="how" className="scroll-mt-16 py-20 sm:py-28">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6">
                            <SectionHeading title={t.how.title} />
                            <ol className="grid gap-6 md:grid-cols-3">
                                {t.how.steps.map((step, index) => {
                                    const StepIcon = stepIcons[index];
                                    return (
                                        <li key={step.title} className="relative rounded-2xl border p-6">
                                            <span className="text-primary/15 absolute end-6 top-4 text-5xl font-bold">{index + 1}</span>
                                            <StepIcon className="text-primary size-8" />
                                            <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                                            <p className="text-muted-foreground mt-2 text-sm">{step.description}</p>
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>
                    </section>

                    {/* Security */}
                    <section id="security" className="bg-sand scroll-mt-16 py-20 sm:py-28">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6">
                            <SectionHeading title={t.security.title} subtitle={t.security.subtitle} />
                            <div className="grid gap-6 md:grid-cols-3">
                                {t.security.items.map((item, index) => {
                                    const Icon = securityIcons[index];
                                    return (
                                        <div key={item.title} className="bg-card rounded-2xl border p-6">
                                            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
                                                <Icon className="size-5" />
                                            </div>
                                            <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                                            <p className="text-muted-foreground mt-2 text-sm">{item.description}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* Developers */}
                    <section id="developers" className="scroll-mt-16 py-20 sm:py-28">
                        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
                            <div>
                                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.developers.title}</h2>
                                <p className="text-muted-foreground mt-4 text-lg">{t.developers.subtitle}</p>
                                <ul className="mt-6 space-y-3">
                                    {t.developers.points.map((point) => (
                                        <li key={point} className="flex items-center gap-3">
                                            <span className="bg-primary size-1.5 shrink-0 rounded-full" />
                                            <span>{point}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="min-w-0 overflow-hidden rounded-2xl border bg-zinc-950 text-zinc-100 shadow-lg">
                                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                                    <span className="font-mono text-xs text-zinc-400">POST /api/v1/ai/chat</span>
                                    <StatusBadge status="inDevelopment" label={t.status.inDevelopment} />
                                </div>
                                <pre dir="ltr" className="overflow-x-auto p-4 text-start text-sm leading-relaxed">
                                    <code>{curlExample}</code>
                                </pre>
                                <p className="border-t border-white/10 px-4 py-3 text-xs text-zinc-400">{t.developers.notice}</p>
                            </div>
                        </div>
                    </section>

                    {/* Call to action */}
                    <section className="px-4 pb-20 sm:px-6 sm:pb-28">
                        <div className="bg-primary text-primary-foreground relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12">
                            <AppLogoIcon aria-hidden="true" className="absolute -end-10 -top-10 size-56 fill-current opacity-10" />
                            <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">{t.cta.title}</h2>
                            <p className="relative mx-auto mt-4 max-w-xl opacity-90">{t.cta.subtitle}</p>
                            <Button asChild size="lg" variant="secondary" className="relative mt-8">
                                <Link href={route('register')}>{t.cta.button}</Link>
                            </Button>
                        </div>
                    </section>
                </main>

                <SiteFooter />
            </div>
        </>
    );
}
