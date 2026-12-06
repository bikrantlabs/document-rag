import { Link, useNavigate } from "react-router";
import { useConversations } from "../hooks/use-conversations";

export function Home() {
  const navigate = useNavigate();
  navigate("/c/new");
  return <div className="flex"></div>;
}
