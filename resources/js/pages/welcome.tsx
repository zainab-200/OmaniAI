import AppLogoIcon from '@/components/app-logo-icon';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';
import { groupItems, serviceGroupKeys, serviceGroups } from '@/lib/services';
import { Head, Link } from '@inertiajs/react';
import { Code2, Gauge, LayoutGrid, Lock, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';

const stepIcons = [UserPlus, LayoutGrid, Sparkles];
const securityIcons = [Lock, ShieldCheck, Gauge];

const curlExample = `curl -X POST "http://127.0.0.1:8000/api/v1/ai/chat" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Summarize this text..."}'`;

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div data-reveal="rise" className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h2>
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
                            <span
                                style={{ '--i': 0 } as React.CSSProperties}
                                className="anim-rise glass text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm"
                            >
                                <span className="bg-gold size-2 animate-pulse rounded-full" />
                                {t.hero.badge}
                            </span>

                            <h1
                                style={{ '--i': 1 } as React.CSSProperties}
                                className="anim-rise mt-8 text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-7xl sm:leading-[1.08]"
                            >
                                {t.hero.titleStart} <span className="text-sunset">{t.hero.titleHighlight}</span>
                            </h1>

                            <p
                                style={{ '--i': 2 } as React.CSSProperties}
                                className="anim-rise text-muted-foreground mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty sm:text-xl"
                            >
                                {t.hero.subtitle}
                            </p>

                            <div
                                style={{ '--i': 3 } as React.CSSProperties}
                                className="anim-rise mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
                            >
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

                            <p style={{ '--i': 4 } as React.CSSProperties} className="anim-rise text-muted-foreground mt-6 text-sm">
                                {t.hero.note}
                            </p>
                        </div>
                    </section>

                    {/* Services */}
                    <section id="services" className="bg-sand scroll-mt-16 py-20 sm:py-28">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6">
                            <SectionHeading title={t.services.title} subtitle={t.services.subtitle} />

                            <div className="grid gap-6 lg:grid-cols-3">
                                {serviceGroupKeys.map((groupKey, groupIndex) => {
                                    const group = serviceGroups[groupKey];
                                    const text = t.services.groups[groupKey];
                                    const GroupIcon = group.icon;

                                    return (
                                        <div
                                            key={groupKey}
                                            data-reveal="train"
                                            style={{ '--i': groupIndex } as React.CSSProperties}
                                            className="card-lift bg-card flex flex-col rounded-3xl p-7 shadow-[0_2px_12px_rgb(0_0_0/0.06)]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="bg-sunset flex size-10 items-center justify-center rounded-xl text-white">
                                                    <GroupIcon style={{ '--i': groupIndex } as React.CSSProperties} className="icon-float size-5" />
                                                </div>
                                                <h3 className="text-xl font-semibold">{text.title}</h3>
                                            </div>
                                            <p className="text-muted-foreground mt-3 text-sm">{text.description}</p>

                                            <ul className="mt-6 space-y-4">
                                                {groupItems(groupKey, t).map((item) => {
                                                    const ItemIcon = item.icon;

                                                    return (
                                                        <li key={item.key} className="flex gap-3">
                                                            <ItemIcon className="text-primary mt-0.5 size-5 shrink-0" />
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                                    <span className="font-medium">{item.title}</span>
                                                                    <StatusBadge status={item.status} />
                                                                </div>
                                                                <p className="text-muted-foreground mt-1 text-sm">{item.description}</p>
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
                                        <li
                                            key={step.title}
                                            data-reveal="train"
                                            style={{ '--i': index } as React.CSSProperties}
                                            className="card-lift bg-sand relative rounded-3xl p-7"
                                        >
                                            <span className="text-primary/15 absolute end-6 top-4 text-5xl font-bold">{index + 1}</span>
                                            <StepIcon style={{ '--i': index } as React.CSSProperties} className="icon-float text-primary size-8" />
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
                                        <div
                                            key={item.title}
                                            data-reveal="train"
                                            style={{ '--i': index } as React.CSSProperties}
                                            className="card-lift bg-card rounded-3xl p-7 shadow-[0_2px_12px_rgb(0_0_0/0.06)]"
                                        >
                                            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                                <Icon style={{ '--i': index } as React.CSSProperties} className="icon-float size-5" />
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
                        <div data-reveal="rise" className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
                            <div>
                                <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t.developers.title}</h2>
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

                            <div className="min-w-0 overflow-hidden rounded-3xl border bg-zinc-950 text-zinc-100 shadow-2xl">
                                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                                    <span className="font-mono text-xs text-zinc-400">POST /api/v1/ai/chat</span>
                                    <StatusBadge status="testing" />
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
                        <div
                            data-reveal="rise"
                            className="bg-sunset relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-6 py-14 text-center text-white sm:px-12"
                        >
                            <AppLogoIcon aria-hidden="true" className="icon-float absolute -end-10 -top-10 size-56 fill-current opacity-10" />
                            <h2 className="relative text-3xl font-semibold tracking-tight sm:text-5xl">{t.cta.title}</h2>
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
