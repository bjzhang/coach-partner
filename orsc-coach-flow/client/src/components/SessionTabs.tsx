import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  ClipboardList,
  Inbox,
  FileText,
  MessageCircle,
  Network,
  Sparkles,
} from "lucide-react";

const TABS = [
  { id: "prepare", label: "准备", icon: ClipboardList },
  { id: "precomm", label: "预沟通", icon: Inbox },
  { id: "script", label: "脚本", icon: FileText },
  { id: "interview", label: "访谈", icon: MessageCircle },
  { id: "visualize", label: "可视化", icon: Network },
  { id: "summary", label: "整合", icon: Sparkles },
] as const;

export function SessionTabs({ sessionId }: { sessionId: number }) {
  const [location] = useLocation();
  return (
    <nav className="mb-8 flex gap-1 overflow-x-auto rounded-lg border border-border bg-card/50 p-1">
      {TABS.map((t) => {
        const href = `/session/${sessionId}/${t.id}`;
        const active = location === href;
        const Icon = t.icon;
        return (
          <Link
            key={t.id}
            href={href}
            className={cn(
              "hover-elevate flex flex-1 min-w-fit items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
              active
                ? "bg-primary text-primary-foreground hover:bg-primary"
                : "text-muted-foreground",
            )}
            data-testid={`tab-${t.id}`}
          >
            <Icon className="h-3.5 w-3.5" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
