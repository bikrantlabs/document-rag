import { useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router";
import {
  ChevronDownIcon,
  PlusIcon,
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
  SidebarRail,
} from "@/frontend/components/ui/sidebar";
import { BrandLockup, BrandMark } from "@/frontend/components/conversation/message-parts";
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
    <Sidebar
      collapsible="icon"
      className="border-r border-[var(--line)] bg-[var(--canvas)]"
    >
      <SidebarHeader className="gap-4 px-3 pt-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <BrandLockup showTagline />
          </div>
          <div className="hidden shrink-0 group-data-[collapsible=icon]:flex">
            <BrandMark />
          </div>
          <SidebarTrigger
            className="shrink-0 text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] group-data-[collapsible=icon]:hidden"
            aria-label="Collapse sidebar"
          />
        </div>

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="New chat"
              onClick={onNewChat}
              className="h-9 gap-2 rounded-[10px] bg-[var(--ink)] px-3 text-[var(--surface)] transition-[background-color,transform] duration-150 hover:bg-[color-mix(in_srgb,var(--ink)_88%,var(--ink-2))] hover:text-[var(--surface)] active:scale-[0.985] group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <PlusIcon className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate text-left text-[13px] font-medium group-data-[collapsible=icon]:hidden">
                New chat
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-3 pt-4">
        <SidebarGroup className="gap-0">
          <SidebarMenu className="mb-5">
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to="/users" />}
                isActive={location.pathname === "/users"}
                tooltip="People"
                className="h-9 gap-2.5 rounded-[8px] px-3 text-[13px] text-[var(--ink-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] data-active:bg-[var(--surface)] data-active:text-[var(--ink)] data-active:shadow-[0_0_0_1px_var(--line)]"
              >
                <UsersIcon
                  className="size-4 shrink-0 text-[var(--ink-3)]"
                  strokeWidth={1.5}
                />
                <span className="min-w-0 flex-1 truncate">People</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

          <SidebarGroupLabel className="mb-2 h-6 px-3 text-[11px] font-medium text-[var(--ink-3)]">
            Recent chats
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {isPending &&
                Array.from({ length: 5 }).map((_, index) => (
                  <SidebarMenuItem key={index}>
                    <div className="flex h-9 items-center px-3">
                      <div
                        className="shimmer h-3 rounded-[4px] bg-[var(--hover-2)]"
                        style={{ width: `${72 - (index % 3) * 14}%` }}
                      />
                    </div>
                  </SidebarMenuItem>
                ))}

              {isError && !data && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Retry"
                    onClick={() => refetch()}
                    className="h-9 gap-2.5 rounded-[8px] px-3 text-[13px] text-[var(--ink-2)] hover:bg-[var(--hover)]"
                  >
                    <RotateCwIcon className="size-4" strokeWidth={1.5} />
                    <span className="truncate">Couldn&apos;t load chats</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {data?.items.length === 0 && (
                <SidebarMenuItem>
                  <p className="px-3 py-1 text-[12.5px] leading-5 text-[var(--ink-3)] group-data-[collapsible=icon]:hidden">
                    Your conversations will appear here
                  </p>
                </SidebarMenuItem>
              )}

              {data?.items.map((conversation, index) => (
                <SidebarMenuItem
                  key={conversation.id}
                  className="rise-in"
                  style={
                    {
                      "--rise-delay": `${Math.min(index, 8) * 24}ms`,
                    } as CSSProperties
                  }
                >
                  <SidebarMenuButton
                    render={<Link to={`/c/${conversation.id}`} />}
                    isActive={conversation.id === activeId}
                    tooltip={conversation.title}
                    onClick={() => onSelectConversation?.(conversation)}
                    className="group/chat relative h-9 gap-2.5 rounded-[8px] px-3 text-[13px] text-[var(--ink-2)] transition-[background-color,color] duration-150 before:absolute before:top-1/2 before:left-0 before:h-4 before:w-[2px] before:-translate-y-1/2 before:rounded-full before:bg-[var(--accent)] before:opacity-0 hover:bg-[var(--hover)] hover:text-[var(--ink)] data-active:bg-[var(--surface)] data-active:text-[var(--ink)] data-active:shadow-[0_0_0_1px_var(--line)] data-active:before:opacity-100"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {conversation.title}
                    </span>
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
                    className="h-9 gap-2.5 rounded-[8px] px-3 text-[13px] text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                  >
                    <ChevronDownIcon className="size-4" strokeWidth={1.5} />
                    <span className="truncate">Load more</span>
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
