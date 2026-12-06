import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router";
import { Home } from "./pages/home";
import { Users } from "./pages/users";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "./components/ui/sidebar";
import { ChatSidebar } from "./components/chat-sidebar";
import { ChatPage } from "./pages/chat";
import { NewChatPage } from "./pages/new-chat";

// Must live inside <BrowserRouter> to call useNavigate().
function AppLayout() {
  const navigate = useNavigate();

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <ChatSidebar onNewChat={() => navigate("/c/new")} />
      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <SidebarTrigger />
          <nav className="flex items-center gap-1 text-sm">
            <Link to="/" className="rounded-md px-2 py-1 hover:bg-muted">
              Home
            </Link>
            <Link to="/users" className="rounded-md px-2 py-1 hover:bg-muted">
              Users
            </Link>
          </nav>
        </header>
        <Routes>
          <Route path="/" element={<NewChatPage />} />
          <Route path="/users" element={<Users />} />
          <Route path="/c/new" element={<NewChatPage />} />
          <Route path="/c/:conversationId" element={<ChatPage />} />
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
