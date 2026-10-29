import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar } from '@/components/ui/sidebar';
import { useLocale } from '@/hooks/use-locale';
import { deleteAllChats, deleteChat, renameChat, setActiveChat, useChats } from '@/lib/chat-store';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { MoreHorizontal, Pencil, SquarePen, Trash2 } from 'lucide-react';
import { useState } from 'react';

/**
 * The saved assistant chats, listed under "Text assistant" in the side menu (like ChatGPT).
 * Chats live in this browser only; see lib/chat-store.ts.
 */
export function NavChats() {
    const { t } = useLocale();
    const th = t.assistant.history;
    const page = usePage<SharedData>();
    const { conversations, activeId, busy } = useChats(page.props.auth.user.id);
    const { isMobile, setOpenMobile } = useSidebar();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);

    const onAssistant = page.url.split('?')[0] === '/assistant';
    const saved = conversations.filter((c) => c.messages.length > 0);

    const open = (id: string | null) => {
        if (busy) return;
        setActiveChat(id);
        if (isMobile) setOpenMobile(false);
        if (!onAssistant) router.visit('/assistant');
    };

    const finishRename = () => {
        if (editingId) renameChat(editingId, editingTitle);
        setEditingId(null);
    };

    return (
        <>
            <SidebarMenuSub className="max-h-[45vh] overflow-y-auto">
                <SidebarMenuSubItem>
                    <SidebarMenuSubButton asChild isActive={onAssistant && activeId === null}>
                        <button type="button" onClick={() => open(null)} disabled={busy} className="w-full">
                            <SquarePen />
                            <span>{t.assistant.newChat}</span>
                        </button>
                    </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                {saved.map((c) => (
                    <SidebarMenuSubItem key={c.id} className="group/chat relative">
                        {editingId === c.id ? (
                            <input
                                autoFocus
                                dir="auto"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onBlur={finishRename}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') finishRename();
                                    if (e.key === 'Escape') setEditingId(null);
                                }}
                                aria-label={th.rename}
                                className="border-input bg-background focus-visible:ring-sidebar-ring h-7 w-full rounded-lg border px-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            />
                        ) : (
                            <>
                                <SidebarMenuSubButton asChild isActive={onAssistant && c.id === activeId}>
                                    <button type="button" onClick={() => open(c.id)} disabled={busy} title={c.title} className="w-full pe-7">
                                        <span dir="auto" className="truncate">
                                            {c.title}
                                        </span>
                                    </button>
                                </SidebarMenuSubButton>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            aria-label={t.assistant.options}
                                            className={cn(
                                                'text-sidebar-foreground/70 hover:text-sidebar-foreground absolute end-0.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md',
                                                'md:opacity-0 md:group-hover/chat:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100',
                                            )}
                                        >
                                            <MoreHorizontal className="size-4" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onSelect={() => {
                                                setEditingId(c.id);
                                                setEditingTitle(c.title);
                                            }}
                                        >
                                            <Pencil />
                                            {th.rename}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => deleteChat(c.id)} className="text-destructive focus:text-destructive">
                                            <Trash2 />
                                            {th.delete}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onSelect={() => setConfirmOpen(true)} className="text-destructive focus:text-destructive">
                                            <Trash2 />
                                            {th.deleteAll}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </>
                        )}
                    </SidebarMenuSubItem>
                ))}
            </SidebarMenuSub>

            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogContent>
                    <DialogTitle>{th.deleteAllTitle}</DialogTitle>
                    <DialogDescription>{th.deleteAllBody}</DialogDescription>
                    <DialogFooter className="gap-2">
                        <DialogClose asChild>
                            <Button variant="secondary">{th.cancel}</Button>
                        </DialogClose>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                deleteAllChats();
                                setConfirmOpen(false);
                            }}
                        >
                            {th.confirm}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
