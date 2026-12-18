import { useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  CheckIcon,
  ChevronDownIcon,
  FolderIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RotateCwIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { SidebarTrigger } from "@/frontend/components/ui/sidebar";
import {
  useConversations,
  useDeleteConversation,
} from "@/frontend/hooks/use-conversations";
import {
  useCreateProject,
  useDeleteProject,
  useProjects,
  useUpdateProject,
} from "@/frontend/hooks/use-projects";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/frontend/components/ui/dropdown-menu";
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
import { ConfirmDialog } from "@/frontend/components/ui/alert-dialog";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import type { Conversation } from "@/src/modules/conversations/types";
import type { Project } from "@/src/modules/projects/types";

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
    standalone: true,
  });

  const location = useLocation();
  const navigate = useNavigate();
  const projectsQuery = useProjects({ limit: 100, offset: 0 });
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const deleteConversation = useDeleteConversation();

  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectName, setEditingProjectName] = useState("");
  const [projectActionError, setProjectActionError] = useState<string | null>(
    null,
  );
  const [conversationActionError, setConversationActionError] = useState<
    string | null
  >(null);
  const [conversationToDelete, setConversationToDelete] =
    useState<Conversation | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const activeId =
    activeConversationId ?? location.pathname.match(/^\/c\/([^/]+)/)?.[1];

  const cancelCreateProject = () => {
    setIsCreatingProject(false);
    setNewProjectName("");
    setProjectActionError(null);
  };

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newProjectName.trim();
    if (!name) return;
    setProjectActionError(null);
    try {
      await createProject.mutateAsync({ name });
      setIsCreatingProject(false);
      setNewProjectName("");
    } catch (error) {
      setProjectActionError(
        error instanceof Error ? error.message : "Failed to create project",
      );
    }
  };

  const startEditingProject = (project: Project) => {
    setEditingProjectId(project.id);
    setEditingProjectName(project.name);
    setProjectActionError(null);
  };

  const cancelEditingProject = () => {
    setEditingProjectId(null);
    setEditingProjectName("");
    setProjectActionError(null);
  };

  const handleRenameProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProjectId) return;
    const name = editingProjectName.trim();
    if (!name) return;
    setProjectActionError(null);
    try {
      await updateProject.mutateAsync({ projectId: editingProjectId, name });
      setEditingProjectId(null);
      setEditingProjectName("");
    } catch (error) {
      setProjectActionError(
        error instanceof Error ? error.message : "Failed to rename project",
      );
    }
  };

  const handleDeleteConversation = async () => {
    const conversation = conversationToDelete;
    if (!conversation) return;
    setConversationActionError(null);
    try {
      await deleteConversation.mutateAsync(conversation.id);
      if (activeId === conversation.id) {
        navigate("/");
      }
      setConversationToDelete(null);
    } catch (error) {
      setConversationActionError(
        error instanceof Error
          ? error.message
          : "Failed to delete conversation",
      );
    }
  };

  const handleDeleteProject = async () => {
    const project = projectToDelete;
    if (!project) return;
    setProjectActionError(null);
    try {
      await deleteProject.mutateAsync(project.id);
      if (location.pathname.startsWith(`/projects/${project.id}`)) {
        navigate("/");
      }
      setProjectToDelete(null);
    } catch (error) {
      setProjectActionError(
        error instanceof Error ? error.message : "Failed to delete project",
      );
    }
  };

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-[var(--line)] bg-[var(--canvas)]"
    >
      <SidebarHeader className="gap-4 px-3 pt-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <Link
              to="/"
              aria-label="Recto home"
              className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <BrandLockup showTagline />
            </Link>
          </div>
          <SidebarTrigger
            className="sidebar-expand-button hidden shrink-0 p-0 [&>svg]:hidden"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <BrandMark />
          </SidebarTrigger>
          <SidebarTrigger
            className="sidebar-collapse-button shrink-0 text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] group-data-[collapsible=icon]:hidden"
            aria-label="Collapse sidebar"
          />
        </div>

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="New chat"
              onClick={onNewChat}
              className="primary-charcoal h-9 gap-2 rounded-[10px] px-3 text-[var(--surface)] transition-[transform] duration-150 hover:text-[var(--surface)] active:scale-[0.985] group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <PlusIcon className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate text-left text-[13px] font-medium group-data-[collapsible=icon]:hidden">
                New chat
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="sidebar-navigation px-3 pt-4">
        <SidebarGroup className="gap-0">
          <SidebarGroupLabel className="mb-2 flex h-6 items-center justify-between px-3 text-[11px] font-medium text-[var(--ink-3)]">
            <span>Projects</span>
            <button
              type="button"
              aria-label="New project"
              onClick={() => {
                setIsCreatingProject(true);
                setProjectActionError(null);
              }}
              className="flex size-6 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] group-data-[collapsible=icon]:hidden"
            >
              <PlusIcon className="size-3.5" strokeWidth={1.75} />
            </button>
          </SidebarGroupLabel>

          <SidebarGroupContent className="mb-5">
            <SidebarMenu className="gap-1">
              {isCreatingProject && (
                <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
                  <form
                    onSubmit={handleCreateProject}
                    className="flex items-center gap-1 px-1"
                  >
                    <input
                      autoFocus
                      value={newProjectName}
                      onChange={(event) =>
                        setNewProjectName(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Escape") cancelCreateProject();
                      }}
                      placeholder="Project name"
                      aria-label="Project name"
                      className="h-8 min-w-0 flex-1 rounded-[7px] border border-[var(--line)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)] focus:border-[var(--line-strong)]"
                    />
                    <button
                      type="submit"
                      aria-label="Create project"
                      disabled={
                        createProject.isPending || !newProjectName.trim()
                      }
                      className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] disabled:opacity-40"
                    >
                      <CheckIcon className="size-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel creating project"
                      onClick={cancelCreateProject}
                      className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                    >
                      <XIcon className="size-3.5" strokeWidth={2} />
                    </button>
                  </form>
                </SidebarMenuItem>
              )}

              {projectActionError && (
                <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
                  <p className="px-3 py-1 text-[11.5px] leading-4 text-[var(--red)]">
                    {projectActionError}
                  </p>
                </SidebarMenuItem>
              )}

              {projectsQuery.isPending &&
                Array.from({ length: 3 }).map((_, index) => (
                  <SidebarMenuItem key={`project-skeleton-${index}`}>
                    <div className="flex h-9 items-center px-3">
                      <div
                        className="shimmer h-3 rounded-[4px] bg-[var(--hover-2)]"
                        style={{ width: `${68 - (index % 3) * 12}%` }}
                      />
                    </div>
                  </SidebarMenuItem>
                ))}

              {projectsQuery.isError && !projectsQuery.data && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Retry"
                    onClick={() => projectsQuery.refetch()}
                    className="h-9 gap-2.5 rounded-[8px] px-3 text-[13px] text-[var(--ink-2)] hover:bg-[var(--hover)]"
                  >
                    <RotateCwIcon className="size-4" strokeWidth={1.5} />
                    <span className="truncate">Couldn&apos;t load projects</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              {projectsQuery.data?.items.length === 0 && !isCreatingProject && (
                <SidebarMenuItem>
                  <p className="px-3 py-1 text-[12.5px] leading-5 text-[var(--ink-3)] group-data-[collapsible=icon]:hidden">
                    Group chats and files into a project
                  </p>
                </SidebarMenuItem>
              )}

              {projectsQuery.data?.items.map((project, index) => (
                <SidebarMenuItem
                  key={project.id}
                  className="rise-in"
                  style={
                    {
                      "--rise-delay": `${Math.min(index, 8) * 24}ms`,
                    } as CSSProperties
                  }
                >
                  {editingProjectId === project.id ? (
                    <form
                      onSubmit={handleRenameProject}
                      className="flex items-center gap-1 px-1 group-data-[collapsible=icon]:hidden"
                    >
                      <input
                        autoFocus
                        value={editingProjectName}
                        onChange={(event) =>
                          setEditingProjectName(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Escape") cancelEditingProject();
                        }}
                        aria-label="Project name"
                        className="h-8 min-w-0 flex-1 rounded-[7px] border border-[var(--line)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--line-strong)]"
                      />
                      <button
                        type="submit"
                        aria-label="Save project name"
                        disabled={
                          updateProject.isPending || !editingProjectName.trim()
                        }
                        className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] disabled:opacity-40"
                      >
                        <CheckIcon className="size-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel renaming project"
                        onClick={cancelEditingProject}
                        className="flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                      >
                        <XIcon className="size-3.5" strokeWidth={2} />
                      </button>
                    </form>
                  ) : (
                    <div className="group/project relative flex items-center">
                      <SidebarMenuButton
                        render={<Link to={`/projects/${project.id}`} />}
                        isActive={location.pathname.startsWith(
                          `/projects/${project.id}`,
                        )}
                        tooltip={project.name}
                        className="group/chat relative h-9 gap-2.5 rounded-[8px] px-3 pr-14 text-[13px] text-[var(--ink-2)] transition-[background-color,color] duration-150 before:absolute before:top-1/2 before:left-0 before:h-4 before:w-[2px] before:-translate-y-1/2 before:rounded-full before:bg-[var(--accent)] before:opacity-0 hover:bg-[var(--hover)] hover:text-[var(--ink)] data-active:bg-[var(--surface)] data-active:text-[var(--ink)] data-active:shadow-[0_0_0_1px_var(--line)] data-active:before:opacity-100"
                      >
                        <FolderIcon
                          className="size-4 shrink-0 text-[var(--ink-3)]"
                          strokeWidth={1.5}
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {project.name}
                        </span>
                      </SidebarMenuButton>
                      <Link
                        to={`/projects/${project.id}/new`}
                        aria-label={`New chat in ${project.name}`}
                        title="New chat in project"
                        className="absolute right-8 z-10 flex size-6 items-center justify-center rounded-[6px] text-[var(--ink-3)] opacity-70 transition-[background-color,color,opacity] hover:bg-[var(--hover-2)] hover:text-[var(--ink)] focus-visible:opacity-100 group-hover/project:opacity-100 group-focus-within/project:opacity-100 group-data-[collapsible=icon]:hidden"
                      >
                        <PlusIcon className="size-3.5" strokeWidth={1.75} />
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`Project actions for ${project.name}`}
                          className="absolute right-1.5 z-10 flex size-6 items-center justify-center rounded-[6px] text-[var(--ink-3)] opacity-0 transition-[background-color,color,opacity] hover:bg-[var(--hover-2)] hover:text-[var(--ink)] focus-visible:opacity-100 group-hover/project:opacity-100 group-focus-within/project:opacity-100 data-popup-open:opacity-100 group-data-[collapsible=icon]:hidden"
                        >
                          <MoreHorizontalIcon
                            className="size-3.5"
                            strokeWidth={1.75}
                          />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem
                            onClick={() => startEditingProject(project)}
                          >
                            <PencilIcon className="size-3.5" strokeWidth={1.5} />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              setProjectActionError(null);
                              setProjectToDelete(project);
                            }}
                          >
                            <Trash2Icon className="size-3.5" strokeWidth={1.5} />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>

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

              {conversationActionError && (
                <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
                  <p className="px-3 py-1 text-[11.5px] leading-4 text-[var(--red)]">
                    {conversationActionError}
                  </p>
                </SidebarMenuItem>
              )}

              {data?.items.map((conversation, index) => {
                const title = conversation.title ?? "New chat";
                return (
                  <SidebarMenuItem
                    key={conversation.id}
                    className="rise-in"
                    style={
                      {
                        "--rise-delay": `${Math.min(index, 8) * 24}ms`,
                      } as CSSProperties
                    }
                  >
                    <div className="group/conversation relative flex items-center">
                      <SidebarMenuButton
                        render={<Link to={`/c/${conversation.id}`} />}
                        isActive={conversation.id === activeId}
                        tooltip={title}
                        onClick={() => onSelectConversation?.(conversation)}
                        className="group/chat relative h-9 gap-2.5 rounded-[8px] px-3 pr-8 text-[13px] text-[var(--ink-2)] transition-[background-color,color] duration-150 before:absolute before:top-1/2 before:left-0 before:h-4 before:w-[2px] before:-translate-y-1/2 before:rounded-full before:bg-[var(--accent)] before:opacity-0 hover:bg-[var(--hover)] hover:text-[var(--ink)] data-active:bg-[var(--surface)] data-active:text-[var(--ink)] data-active:shadow-[0_0_0_1px_var(--line)] data-active:before:opacity-100"
                      >
                        <span className="min-w-0 flex-1 truncate">{title}</span>
                      </SidebarMenuButton>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`Conversation actions for ${title}`}
                          className="absolute right-1.5 flex size-6 items-center justify-center rounded-[6px] text-[var(--ink-3)] opacity-0 transition-[background-color,color,opacity] hover:bg-[var(--hover-2)] hover:text-[var(--ink)] focus-visible:opacity-100 group-hover/conversation:opacity-100 data-popup-open:opacity-100 group-data-[collapsible=icon]:hidden"
                        >
                          <MoreHorizontalIcon
                            className="size-3.5"
                            strokeWidth={1.75}
                          />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              setConversationActionError(null);
                              setConversationToDelete(conversation);
                            }}
                          >
                            <Trash2Icon className="size-3.5" strokeWidth={1.5} />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </SidebarMenuItem>
                );
              })}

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

      <ConfirmDialog
        open={projectToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setProjectToDelete(null);
        }}
        title="Delete project?"
        description={
          projectToDelete
            ? `“${projectToDelete.name}” and its conversations will be deleted. This can’t be undone.`
            : ""
        }
        confirmLabel="Delete project"
        isPending={deleteProject.isPending}
        error={projectActionError}
        icon={Trash2Icon}
        onConfirm={() => void handleDeleteProject()}
      />

      <ConfirmDialog
        open={conversationToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConversationToDelete(null);
        }}
        title="Delete conversation?"
        description={
          conversationToDelete
            ? `“${conversationToDelete.title ?? "New chat"}” and its messages will be deleted. This can’t be undone.`
            : ""
        }
        confirmLabel="Delete conversation"
        isPending={deleteConversation.isPending}
        error={conversationActionError}
        icon={Trash2Icon}
        onConfirm={() => void handleDeleteConversation()}
      />

      <SidebarRail />
    </Sidebar>
  );
}
