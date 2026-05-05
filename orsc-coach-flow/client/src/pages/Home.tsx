import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, ArrowRight, Trash2, ScrollText, Compass, Heart } from "lucide-react";
import { formatDate, statusLabel } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: sessions, isLoading } = useQuery<Session[]>({
    queryKey: ["/api/sessions"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sessions", {
        intervieweeName: "未命名访谈",
        status: "preparing",
      });
      return (await res.json()) as Session;
    },
    onSuccess: (s) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      setLocation(`/session/${s.id}/prepare`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/sessions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({ title: "已删除", description: "访谈记录已移除。" });
    },
  });

  return (
    <AppShell>
      <section className="mx-auto max-w-6xl px-6 pt-12 pb-8">
        <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-primary">
          <span className="inline-block h-px w-8 bg-primary" />
          ORSC · Co-Active Coaching
        </div>
        <h1 className="font-serif text-xl font-semibold leading-tight md:max-w-3xl">
          一场访谈，是一次系统的觉醒。
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground">
          这里是你的共创式系统教练工作台。结构化地准备访谈、记录每一刻的能量与信号，让边缘声音浮现，让第三实体说话——
          最终把对话凝结为受访者愿意带走的、具体可行的承诺。
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            data-testid="button-new-session"
          >
            <Plus className="mr-2 h-4 w-4" />
            开启新的访谈
          </Button>
          <Link href="/library">
            <Button size="lg" variant="outline" data-testid="button-library">
              <ScrollText className="mr-2 h-4 w-4" />
              浏览问题库与原则
            </Button>
          </Link>
        </div>
      </section>

      {/* 价值卡片：三个支柱 */}
      <section className="mx-auto max-w-6xl px-6 pb-12">
        <div className="grid gap-4 md:grid-cols-3">
          <PillarCard
            icon={<Heart className="h-5 w-5" />}
            title="人生经历"
            desc="起点、转折、角色演化、未竟之事——锚定身份的来路与肌理。"
          />
          <PillarCard
            icon={<Compass className="h-5 w-5" />}
            title="人与环境的碰撞"
            desc="系统冲突、边缘声音、重复模式、压抑与爆发——看见关系系统的张力图。"
          />
          <PillarCard
            icon={<ScrollText className="h-5 w-5" />}
            title="底层特质"
            desc="驱动力、价值观、深层信念、影子与意义之源——抵达本质的发问。"
          />
        </div>
      </section>

      {/* 会话列表 */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-serif text-lg font-semibold">访谈档案</h2>
          <span className="text-xs text-muted-foreground">
            共 {sessions?.length ?? 0} 次访谈
          </span>
        </div>

        {isLoading && (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            正在加载……
          </div>
        )}

        {!isLoading && (!sessions || sessions.length === 0) && (
          <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
            <p className="font-serif text-base text-foreground">还没有访谈记录</p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              点击「开启新的访谈」开始你的第一次系统对话。
            </p>
          </div>
        )}

        {sessions && sessions.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                onOpen={() => setLocation(`/session/${s.id}`)}
                onDelete={() => {
                  if (confirm(`确定删除 ${s.intervieweeName} 的访谈记录吗？`)) {
                    deleteMutation.mutate(s.id);
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}

function PillarCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Card className="border-border/60 bg-card/60">
      <CardContent className="pt-6">
        <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
          {icon}
        </div>
        <h3 className="font-serif text-base font-semibold">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{desc}</p>
      </CardContent>
    </Card>
  );
}

function SessionCard({
  session,
  onOpen,
  onDelete,
}: {
  session: Session;
  onOpen: () => void;
  onDelete: () => void;
}) {
  return (
    <Card
      className="hover-elevate group cursor-pointer border-border/60"
      onClick={onOpen}
      data-testid={`card-session-${session.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="font-serif text-base">
            {session.intervieweeName || "未命名"}
          </CardTitle>
          <Badge variant="outline" className="shrink-0 text-[10px]">
            {statusLabel(session.status)}
          </Badge>
        </div>
        {session.intervieweeRole && (
          <p className="text-xs text-muted-foreground">{session.intervieweeRole}</p>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        {session.systemContext && (
          <p className="line-clamp-2 text-xs text-muted-foreground">
            系统：{session.systemContext}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">
            {formatDate(session.updatedAt)}
          </span>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              data-testid={`button-delete-${session.id}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
