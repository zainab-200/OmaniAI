import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';

/** `sub` adds content under an item, by its url (e.g. the chat list under the assistant). */
export function NavMain({ label, items = [], sub = {} }: { label: string; items: NavItem[]; sub?: Record<string, ReactNode> }) {
    const page = usePage();
    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton
                            className="icon-pop"
                            asChild
                            isActive={[item.url, ...(item.alsoActiveOn ?? [])].includes(page.url.split('?')[0])}
                            tooltip={item.title}
                        >
                            <Link href={item.url} prefetch>
                                {item.icon && <item.icon />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                        {sub[item.url]}
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
