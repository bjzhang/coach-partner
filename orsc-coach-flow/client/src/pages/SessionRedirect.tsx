import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@shared/schema";
import { AppShell } from "@/components/AppShell";

export default function SessionRedirect() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { data: session } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });

  useEffect(() => {
    if (!session) return;
    const stage = (() => {
      switch (session.status) {
        case "preparing":
          return "prepare";
        case "scripting":
          return "script";
        case "interviewing":
          return "interview";
        case "summary":
        case "completed":
          return "summary";
        default:
          return "prepare";
      }
    })();
    setLocation(`/session/${id}/${stage}`);
  }, [session, id, setLocation]);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-muted-foreground">
        正在加载……
      </div>
    </AppShell>
  );
}
