import { cn } from '@/lib/utils';

/**
 * Loading animation: a drop falls into water and rings spread out, in the three
 * brand colours. Styles and keyframes live in app.css (.water-ripple); with
 * "reduce motion" turned on it shows still rings instead.
 */
export default function WaterRipple({ size = 40, label, className }: { size?: number; label?: string; className?: string }) {
    return (
        <span role={label ? 'status' : undefined} aria-label={label} className={cn('water-ripple', className)} style={{ width: size, height: size }}>
            <span className="water-ripple__drop" />
            <span className="water-ripple__ring" />
            <span className="water-ripple__ring" />
            <span className="water-ripple__ring" />
        </span>
    );
}
