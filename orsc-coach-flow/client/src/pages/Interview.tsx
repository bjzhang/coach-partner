import { useEffect, useMemo, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session, InterviewResponse } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_META, type QuestionCategory } from "@shared/questions";
import { PRINCIPLES, ENERGY_LABELS, SIGNAL_TAGS } from "@/data/principles";
import { getResponses, getScript } from "@/lib/format";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Activity,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Interview() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });

  const [responses, setResponses] = useState<InterviewResponse[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activePrinciple, setActivePrinciple] = useState(PRINCIPLES[0].id);

  const script = session ? getScript(session) : [];

  useEffect(() => {
    if (session) {
      const existing = getResponses(session);
      const fromScript = getScript(session);
      // 同步：保证每个 script 都有对应的 response 占位
      const merged = fromScript.map((s) => {
        const existingItem = existing.find((r) => r.questionId === s.questionId);
        return (
          existingItem || {
            questionId: s.questionId,
            category: s.category,
            question: s.question,
            answer: "",
            observations: "",
            energy: "" as const,
            signals: [] as string[],
          }
        );
      });
      setResponses(merged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  const current = responses[activeIdx];
  const completedCount = responses.filter((r) => r.answer.trim()).length;

  const updateCurrent = (patch: Partial<InterviewResponse>) => {
    setResponses((prev) => prev.map((r, i) => (i === activeIdx ? { ...r, ...patch } : r)));
  };

  const toggleSignal = (tag: string) => {
    if (!current) return;
    const has = current.signals.includes(tag);
    updateCurrent({
      signals: has ? current.signals.filter((s) => s !== tag) : [...current.signals, tag],
    });
  };

  const saveMutation = useMutation({
    mutationFn: async (advance: boolean) => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        responses: JSON.stringify(responses),
        status: advance ? "summary" : "interviewing",
      });
      return { advance, session: (await res.json()) as Session };
    },
    onSuccess: ({ advance }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      if (advance) {
        setLocation(`/session/${id}/summary`);
      } else {
        toast({ title: "已保存", description: "访谈记录已保存。" });
      }
    },
  });

  // 自动保存（每 30 秒）
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => {
      apiRequest("PATCH", `/api/sessions/${id}`, {
        responses: JSON.stringify(responses),
      }).catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, [responses, id, session]);

  const principle = useMemo(
    () => PRINCIPLES.find((p) => p.id === activePrinciple) || PRINCIPLES[0],
    [activePrinciple],
  );

  if (isLoading || !session) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-muted-foreground">
          加载中……
        </div>
      </AppShell>
    );
  }

  if (script.length === 0) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl px-6 py-10">
          <SessionTabs sessionId={id} />
          <Card>
            <CardContent className="py-12 text-center">
              <p className="font-serif text-base">还没有脚本</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                请先返回上一步编排访谈脚本。
              </p>
              <Button
                className="mt-4"
                onClick={() => setLocation(`/session/${id}/script`)}
                data-testid="button-back-to-script"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回脚本编排
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
              Stage 03 · The Interview
            </p>
            <h1 className="font-serif text-xl font-semibold">
              与 {session.intervieweeName} 的对话
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              进度 {completedCount}/{responses.length}
              {session.systemContext && ` · 系统：${session.systemContext}`}
            </p>
          </div>
          <Button
            onClick={() => saveMutation.mutate(false)}
            variant="outline"
            size="sm"
            data-testid="button-save-interview"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            保存
          </Button>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr_280px]">
          {/* 左：脚本导航 */}
          <aside className="self-start lg:sticky lg:top-24">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="font-serif text-sm">脚本导航</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 px-2">
                {responses.map((r, idx) => {
                  const meta = CATEGORY_META[r.category as QuestionCategory];
                  const filled = !!r.answer.trim();
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={`${r.questionId}-${idx}`}
                      onClick={() => setActiveIdx(idx)}
                      className={`hover-elevate flex w-full items-start gap-2 rounded-md px-2 py-2 text-left ${
                        active ? "bg-primary/10 ring-1 ring-primary/30" : ""
                      }`}
                      data-testid={`nav-q-${idx}`}
                    >
                      <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1">
                        <span className="line-clamp-2 text-xs leading-snug">{r.question}</span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span className="text-[10px] text-muted-foreground">
                            {meta?.label}
                          </span>
                          {filled && (
                            <CheckCircle2 className="h-3 w-3 text-primary" />
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </aside>

          {/* 中：当前问题录入区 */}
          <section>
            {current && (
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {CATEGORY_META[current.category as QuestionCategory]?.label}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      问题 {activeIdx + 1} / {responses.length}
                    </span>
                  </div>
                  <CardTitle className="mt-3 font-serif text-base leading-relaxed">
                    {current.question}
                  </CardTitle>
                  {/* 教练备注 */}
                  {script[activeIdx]?.note && (
                    <div className="mt-3 rounded-md border-l-2 border-primary/50 bg-primary/5 px-3 py-2">
                      <p className="text-xs font-semibold text-primary/90">教练备注</p>
                      <p className="mt-0.5 whitespace-pre-line text-xs text-foreground/80">
                        {script[activeIdx].note}
                      </p>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* 受访者回答 */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      受访者回答
                    </label>
                    <Textarea
                      rows={6}
                      value={current.answer}
                      onChange={(e) => updateCurrent({ answer: e.target.value })}
                      placeholder="记录 Ta 的原话、关键句子、犹豫之处……"
                      data-testid="input-answer"
                    />
                  </div>

                  {/* 教练观察 */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      教练观察 <span className="font-normal text-muted-foreground">（你听到/看到/感受到了什么）</span>
                    </label>
                    <Textarea
                      rows={3}
                      value={current.observations}
                      onChange={(e) => updateCurrent({ observations: e.target.value })}
                      placeholder="身体语言、声音的颤抖、突然的沉默、说到 X 时眼里的光……"
                      data-testid="input-observations"
                    />
                  </div>

                  {/* 能量 */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      能量变化
                    </label>
                    <Select
                      value={current.energy || "none"}
                      onValueChange={(v) =>
                        updateCurrent({
                          energy: v === "none" ? "" : (v as InterviewResponse["energy"]),
                        })
                      }
                    >
                      <SelectTrigger className="w-full" data-testid="select-energy">
                        <SelectValue placeholder="选择能量状态" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">未标注</SelectItem>
                        {Object.entries(ENERGY_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 系统信号 */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      系统信号
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SIGNAL_TAGS.map((tag) => {
                        const active = current.signals.includes(tag);
                        return (
                          <button
                            key={tag}
                            onClick={() => toggleSignal(tag)}
                            className={`hover-elevate rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              active
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground"
                            }`}
                            data-testid={`signal-${tag}`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 翻页 */}
            <div className="mt-4 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                disabled={activeIdx === 0}
                data-testid="button-prev-q"
              >
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                上一题
              </Button>
              {activeIdx === responses.length - 1 ? (
                <Button
                  size="sm"
                  onClick={() => saveMutation.mutate(true)}
                  disabled={saveMutation.isPending}
                  data-testid="button-finish-interview"
                >
                  访谈结束 · 进入整合
                  <Sparkles className="ml-1 h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setActiveIdx((i) => Math.min(responses.length - 1, i + 1))}
                  data-testid="button-next-q"
                >
                  下一题
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </section>

          {/* 右：原则提示卡 */}
          <aside className="self-start lg:sticky lg:top-24">
            <Card className="border-accent/40 bg-accent/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                  <BookOpen className="h-3.5 w-3.5" />
                  框架提示
                </div>
                <CardTitle className="font-serif text-sm">
                  {principle.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge variant="secondary" className="mb-2 text-[10px]">
                  {principle.framework}
                </Badge>
                <p className="text-xs leading-relaxed text-foreground/80">
                  {principle.description}
                </p>
                <div className="mt-3 rounded-md border-l-2 border-primary bg-card/70 px-2.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                    在访谈中
                  </p>
                  <p className="mt-1 text-xs italic leading-relaxed text-foreground/90">
                    "{principle.prompt}"
                  </p>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  <Activity className="mr-1 inline h-3 w-3" />
                  {principle.whenToUse}
                </p>

                {/* 切换 */}
                <div className="mt-4 border-t border-border pt-3">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    其他提示卡
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {PRINCIPLES.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setActivePrinciple(p.id)}
                        className={`hover-elevate rounded px-1.5 py-0.5 text-[10px] ${
                          p.id === activePrinciple
                            ? "bg-primary text-primary-foreground"
                            : "bg-card"
                        }`}
                        data-testid={`principle-${p.id}`}
                      >
                        {p.shortName}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
