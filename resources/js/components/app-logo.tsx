import AppLogoIcon from './app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-[0.6rem] shadow-sm">
                <AppLogoIcon className="size-5 fill-current" />
            </div>
            <div className="ms-1 grid flex-1 text-start text-sm">
                <span className="mb-0.5 truncate leading-none font-semibold">
                    Omani<span className="text-gold">AI</span>
                </span>
            </div>
        </>
    );
}
