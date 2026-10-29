import { NavChats } from '@/components/nav-chats';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { SidebarProfile } from '@/components/sidebar-profile';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useLocale } from '@/hooks/use-locale';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { BarChart3, Code2, House, MessageSquareText, Users } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { t, dir } = useLocale();
    const { auth } = usePage<SharedData>().props;

    const mainNavItems: NavItem[] = [
        {
            title: t.shell.nav.assistant,
            url: '/assistant',
            icon: MessageSquareText,
        },
        {
            title: t.shell.nav.developers,
            url: '/developers',
            // The usage log now lives under the developers section.
            alsoActiveOn: ['/usage'],
            icon: Code2,
        },
    ];

    // Only rendered for admins; the routes themselves are protected server-side too.
    const adminNavItems: NavItem[] = [
        {
            title: t.shell.nav.users,
            url: '/admin/users',
            icon: Users,
        },
        {
            title: t.shell.nav.adminUsage,
            url: '/admin/usage',
            icon: BarChart3,
        },
    ];

    const footerNavItems: NavItem[] = [
        {
            title: t.shell.nav.home,
            url: '/',
            icon: House,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset" side={dir === 'rtl' ? 'right' : 'left'}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/assistant" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <SidebarProfile />
            </SidebarHeader>

            <SidebarContent>
                <NavMain label={t.shell.sections.platform} items={mainNavItems} sub={{ '/assistant': <NavChats /> }} />
                {auth.isAdmin && <NavMain label={t.shell.sections.admin} items={adminNavItems} />}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
            </SidebarFooter>
        </Sidebar>
    );
}
