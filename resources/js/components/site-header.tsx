import AppLogo from '@/components/app-logo';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import LanguageSwitcher from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useLocale } from '@/hooks/use-locale';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Menu } from 'lucide-react';

export default function SiteHeader() {
    const { auth } = usePage<SharedData>().props;
    const { t, dir } = useLocale();

    const links = [
        { href: '#services', label: t.nav.services },
        { href: '#how', label: t.nav.howItWorks },
        { href: '#security', label: t.nav.security },
        { href: '#developers', label: t.nav.developers },
    ];

    const authButtons = auth.user ? (
        <Button asChild size="sm">
            <Link href={route('dashboard')}>{t.nav.dashboard}</Link>
        </Button>
    ) : (
        <>
            <Button asChild variant="ghost" size="sm">
                <Link href={route('login')}>{t.nav.login}</Link>
            </Button>
            <Button asChild size="sm">
                <Link href={route('register')}>{t.nav.register}</Link>
            </Button>
        </>
    );

    return (
        <header className="bg-background/80 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 border-b backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
                <Link href={route('home')} className="flex items-center gap-2" aria-label="OmaniAI">
                    <AppLogo />
                </Link>

                <nav className="ms-6 hidden items-center gap-1 lg:flex">
                    {links.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            className="text-muted-foreground hover:text-foreground rounded-md px-3 py-2 text-sm font-medium transition-colors"
                        >
                            {link.label}
                        </a>
                    ))}
                </nav>

                <div className="ms-auto flex items-center gap-1">
                    <LanguageSwitcher />
                    <AppearanceToggleDropdown />
                    <div className="hidden items-center gap-2 ps-2 sm:flex">{authButtons}</div>

                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t.nav.openMenu}>
                                <Menu className="size-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side={dir === 'rtl' ? 'left' : 'right'} dir={dir} className="flex flex-col gap-6">
                            <SheetTitle className="text-start">{t.nav.menu}</SheetTitle>
                            <nav className="flex flex-col gap-1">
                                {links.map((link) => (
                                    <a key={link.href} href={link.href} className="hover:bg-accent rounded-md px-3 py-2 text-base font-medium">
                                        {link.label}
                                    </a>
                                ))}
                            </nav>
                            <div className="mt-auto flex flex-col gap-2 sm:hidden [&>*]:w-full">{authButtons}</div>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}
