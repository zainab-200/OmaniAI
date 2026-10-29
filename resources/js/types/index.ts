import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
    isAdmin: boolean;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    /** Other pages that belong to this item and keep it highlighted. */
    alsoActiveOn?: string[];
}

export interface SharedData {
    name: string;
    locale: 'ar' | 'en';
    flash: { success?: string | null };
    quote: { message: string; author: string };
    auth: Auth;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    role: 'user' | 'admin';
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}
