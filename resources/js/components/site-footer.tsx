import AppLogo from '@/components/app-logo';
import { useLocale } from '@/hooks/use-locale';

export default function SiteFooter() {
    const { t } = useLocale();

    const links = [
        { href: '#services', label: t.nav.services },
        { href: '#how', label: t.nav.howItWorks },
        { href: '#security', label: t.nav.security },
        { href: '#developers', label: t.nav.developers },
    ];

    return (
        <footer className="border-t">
            <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
                <div className="max-w-sm space-y-3">
                    <div className="flex items-center gap-2">
                        <AppLogo />
                    </div>
                    <p className="text-muted-foreground text-sm">{t.footer.tagline}</p>
                </div>
                <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    {links.map((link) => (
                        <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground">
                            {link.label}
                        </a>
                    ))}
                </nav>
            </div>
            <div className="text-muted-foreground border-t py-6 text-center text-xs">
                © {new Date().getFullYear()} OmaniAI. {t.footer.rights}
            </div>
        </footer>
    );
}
