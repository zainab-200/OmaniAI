import { useLocale } from '@/hooks/use-locale';
import { type ServiceStatus } from '@/lib/services';
import { cn } from '@/lib/utils';

const statusStyles: Record<ServiceStatus, string> = {
    testing: 'bg-sky-600/10 text-sky-700 ring-sky-600/20 dark:text-sky-400',
    inDevelopment: 'bg-primary/10 text-primary ring-primary/20',
    soon: 'bg-gold/10 text-gold ring-gold/25',
    planned: 'bg-muted text-muted-foreground ring-border',
};

export default function StatusBadge({ status, className }: { status: ServiceStatus; className?: string }) {
    const { t } = useLocale();

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                statusStyles[status],
                className,
            )}
        >
            {t.status[status]}
        </span>
    );
}
