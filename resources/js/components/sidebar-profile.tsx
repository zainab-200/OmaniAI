import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { useLocale } from '@/hooks/use-locale';
import { useIsMobile } from '@/hooks/use-mobile';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { ChevronsUpDown, ShieldCheck } from 'lucide-react';

/**
 * The signed-in person, shown at the top of the side menu: avatar, name and account type.
 * Opens the account menu (settings, sign out).
 */
export function SidebarProfile() {
    const { auth } = usePage<SharedData>().props;
    const { t, dir } = useLocale();
    const { state } = useSidebar();
    const isMobile = useIsMobile();
    const getInitials = useInitials();
    const user = auth.user;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            tooltip={user.name}
                            className="from-primary/15 to-primary/5 hover:from-primary/20 data-[state=open]:from-primary/20 h-auto gap-3 rounded-2xl bg-gradient-to-br p-2.5 group-data-[collapsible=icon]:bg-none"
                        >
                            <Avatar className="ring-primary/40 ring-offset-sidebar size-10 shrink-0 rounded-full ring-2 ring-offset-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:ring-offset-0">
                                <AvatarImage src={user.avatar} alt={user.name} />
                                <AvatarFallback className="from-primary bg-gradient-to-br to-[#5e5ce6] font-semibold text-white">
                                    {getInitials(user.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="grid min-w-0 flex-1 text-start leading-tight">
                                <span dir="auto" className="truncate text-[15px] font-semibold">
                                    {user.name}
                                </span>
                                <span className="text-muted-foreground mt-0.5 flex items-center gap-1 text-xs">
                                    {auth.isAdmin && <ShieldCheck className="text-primary size-3.5" />}
                                    {t.dashboard.account.roles[user.role]}
                                </span>
                            </div>
                            <ChevronsUpDown className="text-muted-foreground size-4 shrink-0" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl"
                        align="start"
                        side={isMobile ? 'bottom' : state === 'collapsed' ? (dir === 'rtl' ? 'left' : 'right') : 'bottom'}
                    >
                        <UserMenuContent user={user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
