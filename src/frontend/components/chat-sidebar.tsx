import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  ChevronDownIcon,
  RotateCwIcon,
  UsersIcon,
} from "lucide-react";
import { SidebarTrigger } from "@/frontend/components/ui/sidebar";
import { useConversations } from "@/frontend/hooks/use-conversations";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
} from "@/frontend/components/ui/sidebar";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import type { Conversation } from "@/src/modules/conversations/types";

type ChatSidebarProps = {
  activeConversationId?: string;
  onSelectConversation?: (conversation: Conversation) => void;
  onNewChat?: () => void;
};

export function ChatSidebar({
  activeConversationId,
  onSelectConversation,
  onNewChat,
}: ChatSidebarProps) {
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const { data, isPending, isError, isFetching, refetch } = useConversations({
    limit,
    offset: 0,
  });

  const location = useLocation();
  const activeId =
    activeConversationId ?? location.pathname.match(/^\/c\/([^/]+)/)?.[1];

  return (
    <Sidebar collapsible="icon" className="border-r border-[var(--line)] bg-[var(--canvas)]">
      <SidebarHeader className="px-3 pt-3">
        <div className="flex justify-end">
          <SidebarTrigger className="text-[var(--ink-2)] hover:bg-[var(--hover)] active:scale-[0.96]" aria-label="Collapse sidebar" />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="New chat" onClick={onNewChat} className="h-10 rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-[var(--ink)] shadow-[0_1px_2px_oklch(0.2_0.02_260_/_0.06)] hover:bg-[var(--hover)] active:scale-[0.98]">
              <div className="flex flex-1 items-center text-left">
                <span className="truncate text-[13px] font-medium">New chat</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2 pt-5">
        <SidebarGroup className="gap-1">
          <SidebarMenu className="mb-4">
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to="/users" />}
                isActive={location.pathname === "/users"}
                tooltip="People"
                className="h-9 rounded-md px-3 text-[13px] text-[var(--ink-2)] hover:bg-[var(--hover)] hover:text-[var(--ink)] data-active:bg-[var(--surface)] data-active:text-[var(--ink)]"
              >
                <UsersIcon className="text-[var(--ink-3)]" strokeWidth={1.7} />
                <span>People</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarGroupLabel className="h-7 px-3 text-[11px] font-medium tracking-[0.01em] text-[var(--ink-3)]">Recent chats</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {isPending &&
                Array.from({ length: 5 }).map((_, index) => (
                  <SidebarMenuItem key={index}>
                    <SidebarMenuSkeleton showIcon />
                  </SidebarMenuItem>
                ))}

              {isError && !data && (
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Retry" onClick={() => refetch()}>
                    <RotateCwIcon />
                    <span>Couldn&apos;t load chats</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {data?.items.length === 0 && (
                <SidebarMenuItem>
                  <p className="px-3 py-2 text-xs leading-5 text-[var(--ink-3)] group-data-[collapsible=icon]:hidden">
                    Your conversations will appear here.
                  </p>
                </SidebarMenuItem>
              )}

              {data?.items.map((conversation) => (
                <SidebarMenuItem key={conversation.id}>
                  <SidebarMenuButton
                    render={<Link to={`/c/${conversation.id}`} />}
                    isActive={conversation.id === activeId}
                    tooltip={conversation.title}
                    onClick={() => onSelectConversation?.(conversation)}
                    className="h-9 rounded-md px-3 text-[13px] text-[var(--ink-2)] transition-[background-color,color,transform] duration-150 ease-out hover:bg-[var(--hover)] hover:text-[var(--ink)] active:scale-[0.98] data-active:bg-[var(--surface)] data-active:text-[var(--ink)] data-active:shadow-[0_0_0_1px_var(--line)]"
                  >
                    <span>{conversation.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {data?.hasMore && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    disabled={isFetching}
                    onClick={() =>
                      setLimit((current) => current + DEFAULT_PAGE_SIZE)
                    }
                  >
                    <ChevronDownIcon />
                    <span>Load more</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
