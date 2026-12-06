import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  ChevronDownIcon,
  MessageSquareIcon,
  PlusIcon,
  RotateCwIcon,
} from "lucide-react";
import { useConversations } from "@/frontend/hooks/use-conversations";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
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
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="New chat" onClick={onNewChat}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <MessageSquareIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate font-medium">Chats</span>
                <span className="truncate text-xs text-muted-foreground">
                  Document assistant
                </span>
              </div>
              <PlusIcon className="ml-auto" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Conversations</SidebarGroupLabel>
          <SidebarGroupAction title="New chat" onClick={onNewChat}>
            <PlusIcon />
            <span className="sr-only">New chat</span>
          </SidebarGroupAction>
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
                  <p className="px-2 py-1.5 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                    No conversations yet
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
                  >
                    <MessageSquareIcon />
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
