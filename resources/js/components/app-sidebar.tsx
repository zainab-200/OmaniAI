import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useLocale } from '@/hooks/use-locale';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Activity, BarChart3, Code2, House, LayoutGrid, MessageSquareText, Users } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { t, dir } = useLocale();
    const { auth } = usePage<SharedData>().props;

    const mainNavItems: NavItem[] = [
        {
            title: t.shell.nav.dashboard,
            url: '/dashboard',
            icon: LayoutGrid,
        },
        {
            title: t.shell.nav.assistant,
            url: '/assistant',
            icon: MessageSquareText,
        },
        {
            title: t.shell.nav.developers,
            url: '/developers',
            icon: Code2,
        },
        {
            title: t.shell.nav.usage,
            url: '/usage',
            icon: Activity,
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
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain label={t.shell.sections.platform} items={mainNavItems} />
                {auth.isAdmin && <NavMain label={t.shell.sections.admin} items={adminNavItems} />}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
