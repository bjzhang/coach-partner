import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session, Commitment, CoachProfile } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  getCommitments,
  getFollowUps,
  getResponses,
  buildMarkdownReport,
  downloadMarkdown,
} from "@/lib/format";
import { CATEGORY_META } from "@shared/questions";
import {
  Save,
  Download,
  Plus,
  Trash2,
  CheckCircle,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Summary() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });
  const { data: profile } = useQuery<CoachProfile>({
    queryKey: ["/api/coach-profile"],
  });

  const [systemObs, setSystemObs] = useState("");
  const [insights, setInsights] = useState("");
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [newCommitment, setNewCommitment] = useState("");
  const [newCommitmentBy, setNewCommitmentBy] = useState("");
  const [newFollowUp, setNewFollowUp] = useState("");

  useEffect(() => {
    if (session) {
      setSystemObs(session.systemObservations || "");
      setInsights(session.insights || "");
      setCommitments(getCommitments(session));
      setFollowUps(getFollowUps(session));
    }
  }, [session]);

  const saveMutation = useMutation({
    mutationFn: async (markComplete: boolean) => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        systemObservations: systemObs,
        insights,
        intervieweeCommitments: JSON.stringify(commitments),
        coachFollowUps: JSON.stringify(followUps),
        status: markComplete ? "completed" : "summary",
      });
      return (await res.json()) as Session;
    },
    onSuccess: (s) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({
        title: s.status === "completed" ? "访谈已完成" : "已保存",
        description:
          s.status === "completed" ? "可以随时返回查看或导出。" : "整合内容已记录。",
      });
    },
  });

  const addCommitment = () => {
    if (!newCommitment.trim()) return;
    setCommitments((prev) => [
      ...prev,
      { text: newCommitment.trim(), by: newCommitmentBy.trim() },
    ]);
    setNewCommitment("");
    setNewCommitmentBy("");
  };

  const addFollowUp = () => {
    if (!newFollowUp.trim()) return;
    setFollowUps((prev) => [...prev, newFollowUp.trim()]);
    setNewFollowUp("");
  };

  const exportMd = () => {
    if (!session) return;
    // 构造一个最新版本的 session 用于导出
    const fresh: Session = {
      ...session,
      systemObservations: systemObs,
      insights,
      intervieweeCommitments: JSON.stringify(commitments),
      coachFollowUps: JSON.stringify(followUps),
    };
    const md = buildMarkdownReport(fresh, profile);
    const filename = `${session.intervieweeName || "访谈"}_${new Date(
      session.createdAt,
    )
      .toISOString()
      .slice(0, 10)}.md`;
    downloadMarkdown(filename, md);
    toast({ title: "已导出", description: filename });
  };

  if (isLoading || !session) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl px-6 py-12 text-sm text-muted-foreground">
          加载中……
        </div>
      </AppShell>
    );
  }

  const responses = getResponses(session);
  const responsesWithSignals = responses.filter((r) => r.signals?.length > 0);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
              Stage 04 · Integration
            </p>
            <h1 className="font-serif text-xl font-semibold">整合洞察 · 锚定行动</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              访谈不在最后一个问题处结束，而是在下一次行动里继续。把这场对话凝结成一份对受访者有用、对你也有用的备忘。
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation(`/session/${id}/interview`)}
              data-testid="button-back-interview"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              回到访谈
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportMd}
              data-testid="button-export-md"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              导出 Markdown
            </Button>
          </div>
        </header>

        {/* 信号速览 */}
        {responsesWithSignals.length > 0 && (
          <Card className="mb-6 border-primary/30 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-sm">
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                访谈中浮现的系统信号
              </CardTitle>
              <CardDescription>这些时刻最值得在整合中重点关注。</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {responsesWithSignals.map((r, i) => (
                  <li key={i} className="rounded-md border border-border/50 bg-card p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {CATEGORY_META[r.category as keyof typeof CATEGORY_META]?.label}
                      </Badge>
                      {r.signals.map((s) => (
                        <Badge key={s} className="bg-primary/15 text-[10px] text-primary">
                          {s}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{r.question}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <div className="space-y-6">
          {/* 系统层面观察 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">
                系统层面的整体观察
              </CardTitle>
              <CardDescription>
                ORSC 视角：第三实体说了什么？哪个边缘声音浮出？是否有幽灵角色？
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={6}
                value={systemObs}
                onChange={(e) => setSystemObs(e.target.value)}
                placeholder="例：这个团队的「第三实体」想要的是清晰的方向感，但被『不能让任何人难堪』这个主流压住了。最被忽略的边缘声音是 X……"
                data-testid="input-system-obs"
              />
            </CardContent>
          </Card>

          {/* 核心洞察 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">核心洞察</CardTitle>
              <CardDescription>
                如果只能写下三句话总结这场对话，你会写什么？
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={5}
                value={insights}
                onChange={(e) => setInsights(e.target.value)}
                placeholder="1. ……
2. ……
3. ……"
                data-testid="input-insights"
              />
            </CardContent>
          </Card>

          {/* 受访者承诺 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">
                受访者的承诺
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  {commitments.length}
                </Badge>
              </CardTitle>
              <CardDescription>
                Ta 愿意带走去做的、具体可衡量的小动作。一次不超过 3 项。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="mb-4 space-y-2">
                {commitments.map((c, i) => (
                  <li
                    key={i}
                    className="flex items-start justify-between gap-2 rounded-md border border-border bg-card p-3"
                    data-testid={`commitment-${i}`}
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div>
                        <p className="text-sm leading-relaxed">{c.text}</p>
                        {c.by && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            截止：{c.by}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() =>
                        setCommitments((prev) => prev.filter((_, j) => j !== i))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="rounded-md border border-dashed border-border bg-muted/30 p-3">
                <Textarea
                  rows={2}
                  value={newCommitment}
                  onChange={(e) => setNewCommitment(e.target.value)}
                  placeholder="承诺内容（具体到一个动作）"
                  className="mb-2"
                  data-testid="input-new-commitment"
                />
                <div className="flex gap-2">
                  <Input
                    value={newCommitmentBy}
                    onChange={(e) => setNewCommitmentBy(e.target.value)}
                    placeholder="时间承诺（可选，例：本周五前）"
                    className="flex-1"
                    data-testid="input-new-commitment-by"
                  />
                  <Button
                    size="sm"
                    onClick={addCommitment}
                    disabled={!newCommitment.trim()}
                    data-testid="button-add-commitment"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    加入
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 教练跟进 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">
                教练跟进事项
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  {followUps.length}
                </Badge>
              </CardTitle>
              <CardDescription>
                你给自己的备忘——下次该问什么？哪个方向需要深化？
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="mb-4 space-y-2">
                {followUps.map((f, i) => (
                  <li
                    key={i}
                    className="flex items-start justify-between gap-2 rounded-md border border-border bg-card p-3"
                    data-testid={`followup-${i}`}
                  >
                    <p className="text-sm leading-relaxed">{f}</p>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => setFollowUps((prev) => prev.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="rounded-md border border-dashed border-border bg-muted/30 p-3">
                <div className="flex gap-2">
                  <Input
                    value={newFollowUp}
                    onChange={(e) => setNewFollowUp(e.target.value)}
                    placeholder="例：下次回访时探索 Ta 与父亲那条线"
                    className="flex-1"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addFollowUp();
                    }}
                    data-testid="input-new-followup"
                  />
                  <Button
                    size="sm"
                    onClick={addFollowUp}
                    disabled={!newFollowUp.trim()}
                    data-testid="button-add-followup"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    加入
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => saveMutation.mutate(false)}
            disabled={saveMutation.isPending}
            data-testid="button-save-summary"
          >
            <Save className="mr-2 h-4 w-4" />
            保存
          </Button>
          <Button
            onClick={() => saveMutation.mutate(true)}
            disabled={saveMutation.isPending}
            data-testid="button-mark-complete"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            标记为已完成
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
