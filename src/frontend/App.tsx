import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router";
import { Users } from "./pages/users";
import {
  SidebarInset,
  SidebarProvider,
} from "./components/ui/sidebar";
import { ChatSidebar } from "./components/chat-sidebar";
import { ChatPage } from "./pages/chat";
import { NewChatPage } from "./pages/new-chat";
import { ProjectPage } from "./pages/project";

function LegacyProjectNewRoute() {
  const { projectId } = useParams<{ projectId: string }>();
  return <Navigate to={`/projects/${projectId}`} replace />;
}

// Must live inside <BrowserRouter> to call useNavigate().
function AppLayout() {
  const navigate = useNavigate();
  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <ChatSidebar onNewChat={() => navigate("/c/new")} />
      <SidebarInset className="min-h-0 overflow-hidden bg-[var(--page)]">
        <Routes>
          <Route path="/" element={<NewChatPage />} />
          <Route path="/users" element={<Users />} />
          <Route path="/c/new" element={<NewChatPage />} />
          <Route path="/c/:conversationId" element={<ChatPage />} />
          <Route path="/projects/:projectId" element={<ProjectPage />} />
          <Route path="/projects/:projectId/new" element={<LegacyProjectNewRoute />} />
          <Route path="*" element={<p className="p-4">Page not found</p>} />
        </Routes>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
