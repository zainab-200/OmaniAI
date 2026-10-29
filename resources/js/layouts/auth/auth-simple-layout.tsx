import AppLogoIcon from '@/components/app-logo-icon';
import LanguageSwitcher from '@/components/language-switcher';
import { Link } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    return (
        <div className="aurora relative flex min-h-svh flex-col items-center justify-center gap-6 p-4 sm:p-6 md:p-10">
            <LanguageSwitcher className="absolute end-4 top-4" />
            <div className="anim-rise bg-card w-full max-w-sm rounded-3xl p-6 shadow-[0_2px_16px_rgb(0_0_0/0.06)] sm:p-8">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link href={route('home')} className="flex flex-col items-center gap-2 font-medium">
                            <div className="anim-glow bg-sunset mb-1 flex size-12 items-center justify-center rounded-[0.9rem] text-white shadow-sm">
                                <AppLogoIcon className="size-7 fill-current" />
                            </div>
                            <span className="sr-only">OmaniAI</span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-2xl font-semibold">{title}</h1>
                            <p className="text-muted-foreground text-center text-sm">{description}</p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
