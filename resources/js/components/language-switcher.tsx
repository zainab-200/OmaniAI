import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';
import { cn } from '@/lib/utils';
import { Languages } from 'lucide-react';

export default function LanguageSwitcher({ className }: { className?: string }) {
    const { locale, t, setLocale } = useLocale();
    const next = locale === 'ar' ? 'en' : 'ar';

    return (
        <Button
            variant="ghost"
            size="sm"
            className={cn('gap-1.5', className)}
            onClick={() => setLocale(next)}
            aria-label={t.language.switchLabel}
            title={t.language.switchLabel}
        >
            <Languages />
            <span lang={next}>{t.language.other}</span>
        </Button>
    );
}
