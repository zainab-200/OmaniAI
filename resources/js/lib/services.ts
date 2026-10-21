import { type Messages } from '@/i18n/en';
import {
    Activity,
    BarChart3,
    Building2,
    Clapperboard,
    Code2,
    FileText,
    ImageIcon,
    KeyRound,
    type LucideIcon,
    MessageSquareText,
    Plug,
    User,
    Workflow,
} from 'lucide-react';

// Single source of truth for every OmaniAI service and its REAL status.
// Used by the landing page and the dashboard. Update a status only when the
// feature actually works — never mark something "available" before that.

export type ServiceStatus = keyof Messages['status'];

type Groups = Messages['services']['groups'];
export type ServiceGroupKey = keyof Groups;

export type ServiceItem = { icon: LucideIcon; status: ServiceStatus };

export const serviceGroups: {
    [G in ServiceGroupKey]: { icon: LucideIcon; items: { [I in keyof Groups[G]['items']]: ServiceItem } };
} = {
    individuals: {
        icon: User,
        items: {
            // Built and wired to Kimi; becomes "available" only after a successful test with a real key.
            textAssistant: { icon: MessageSquareText, status: 'testing' },
            documents: { icon: FileText, status: 'soon' },
            images: { icon: ImageIcon, status: 'planned' },
            video: { icon: Clapperboard, status: 'planned' },
        },
    },
    businesses: {
        icon: Building2,
        items: {
            dataAnalysis: { icon: BarChart3, status: 'soon' },
            integration: { icon: Plug, status: 'inDevelopment' },
            automation: { icon: Workflow, status: 'planned' },
        },
    },
    developers: {
        icon: Code2,
        items: {
            restApi: { icon: Code2, status: 'inDevelopment' },
            apiKeys: { icon: KeyRound, status: 'inDevelopment' },
            usage: { icon: Activity, status: 'inDevelopment' },
        },
    },
};

export const serviceGroupKeys = Object.keys(serviceGroups) as ServiceGroupKey[];

/** A group's items as [key, item, translated text] tuples, ready to render. */
export function groupItems(group: ServiceGroupKey, t: Messages) {
    const text = t.services.groups[group].items as Record<string, { title: string; description: string }>;
    return (Object.entries(serviceGroups[group].items) as [string, ServiceItem][]).map(([key, item]) => ({ key, ...item, ...text[key] }));
}
