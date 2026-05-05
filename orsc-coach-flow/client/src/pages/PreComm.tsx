import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session, PreCommEntry, PreCommQuestionnaire, PreCommType } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import {
  ArrowLeft, ArrowRight, Save, Plus, Trash2, MessagesSquare,
  FileText, Mic, Mail, ClipboardList, Loader2, Sparkles, Radar, BookOpen, ListOrdered,
} from "lucide-react";
import {
  getPreCommMaterials, getPreCommQuestionnaire, EMPTY_QUESTIONNAIRE,
  formatDate, getPreCommAiBundle,
} from "@/lib/format";
import { getQuestionById } from "@shared/questions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";

const TYPE_OPTIONS: { value: PreCommType; label: string; icon: React.ElementType }[] = [
  { value: "text", label: "笔记 / 文本", icon: FileText },
  { value: "chat", label: "聊天记录", icon: MessagesSquare },
  { value: "email", label: "邮件 / 信件", icon: Mail },
  { value: "voice_note", label: "语音整理", icon: Mic },
  { value: "questionnaire", label: "回填问卷", icon: ClipboardList },
];

const TYPE_LABEL: Record<PreCommType, string> = TYPE_OPTIONS.reduce(
  (acc, t) => ({ ...acc, [t.value]: t.label }),
  {} as Record<PreCommType, string>,
);

const QUESTIONNAIRE_FIELDS: Array<{
  key: keyof PreCommQuestionnaire;
  label: string;
  hint: string;
}> = [
  { key: "motivation", label: "来意", hint: "Ta 为什么想做这次访谈？是谁推动的？" },
  { key: "mainTopics", label: "主话题", hint: "Ta 想聊的核心议题，列 1–3 个。" },
  { key: "stuckPoints", label: "卡点", hint: "Ta 自己反复提到、绕不过去的点。" },
  { key: "expectations", label: "期待", hint: "如果这次访谈走得很好，Ta 期待发生什么？" },
  { key: "concerns", label: "担忧", hint: "Ta 担心、抗拒、或不想触碰的部分。" },
  { key: "context", label: "当前情境", hint: "Ta 当下生活/工作/关系的整体处境。" },
  { key: "recentEvents", label: "近期关键事件", hint: "最近发生了什么改变 Ta 的状态？" },
];

export default function PreComm() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });

  const [materials, setMaterials] = useState<PreCommEntry[]>([]);
  const [questionnaire, setQuestionnaire] = useState<PreCommQuestionnaire>(EMPTY_QUESTIONNAIRE);

  // 新条目草稿
  const [draftType, setDraftType] = useState<PreCommType>("text");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");

  useEffect(() => {
    if (session) {
      setMaterials(getPreCommMaterials(session));
      setQuestionnaire(getPreCommQuestionnaire(session));
    }
  }, [session]);

  const aiMutation = useMutation({
    mutationFn: async (mode: "signals" | "domain" | "script" | "all") => {
      const res = await apiRequest("POST", `/api/sessions/${id}/ai/precomm`, {
        mode,
        materials,
        questionnaire,
      });
      return (await res.json()) as Session;
    },
    onSuccess: (_, mode) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      const label =
        mode === "signals"
          ? "信号提炼"
          : mode === "domain"
            ? "领域调查"
            : mode === "script"
              ? "智能选题"
              : "一键生成";
      toast({ title: "AI 已完成", description: `${label} 结果已写入本访谈。` });
    },
    onError: (e: Error) => {
      toast({
        title: "AI 调用失败",
        description: e.message || "请检查网络与 OPENAI_API_KEY 配置。",
        variant: "destructive",
      });
    },
  });

  const applyScriptMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/sessions/${id}/ai/apply-script`, {});
      return (await res.json()) as { session: Session; addedCount: number };
    },
    onSuccess: ({ addedCount }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({
        title: "已合并到访谈脚本",
        description:
          addedCount > 0
            ? `在脚本中追加了 ${addedCount} 道库内题目（已存在的 id 会跳过）。`
            : "没有新题可追加，或 AI 尚未生成选题。",
      });
    },
    onError: (e: Error) => {
      toast({
        title: "合并失败",
        description: e.message,
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ advance }: { advance: boolean }) => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        preCommMaterials: JSON.stringify(materials),
        preCommQuestionnaire: JSON.stringify(questionnaire),
        status: advance ? "scripting" : session?.status || "preparing",
      });
      return { advance, session: (await res.json()) as Session };
    },
    onSuccess: ({ advance }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      if (advance) {
        setLocation(`/session/${id}/script`);
      } else {
        toast({ title: "已保存", description: "预沟通材料已记录。" });
      }
    },
  });

  const addMaterial = () => {
    if (!draftContent.trim()) {
      toast({ title: "内容为空", description: "请先填写材料内容。", variant: "destructive" });
      return;
    }
    const entry: PreCommEntry = {
      id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: draftType,
      title: draftTitle.trim() || `${TYPE_LABEL[draftType]} · ${formatDate(Date.now())}`,
      content: draftContent.trim(),
      createdAt: Date.now(),
    };
    setMaterials([entry, ...materials]);
    setDraftTitle("");
    setDraftContent("");
  };

  const removeMaterial = (mid: string) => {
    setMaterials(materials.filter((m) => m.id !== mid));
  };

  const updateQ = (k: keyof PreCommQuestionnaire, v: string) =>
    setQuestionnaire((q) => ({ ...q, [k]: v }));

  if (isLoading || !session) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl px-6 py-12 text-sm text-muted-foreground">加载中……</div>
      </AppShell>
    );
  }

  const aiBundle = getPreCommAiBundle(session);
  const aiBusy = aiMutation.isPending || applyScriptMutation.isPending;

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-8">
          <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
            Stage 02 · Pre-Communication
          </p>
          <h1 className="font-serif text-xl font-semibold">预沟通中心</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            访谈不是从你按下「开始」那一刻起的——它从受访者第一次给你发消息那一刻就已经开始。在这里收集所有能拿到的痕迹：聊天记录、邮件、Ta 自己写的笔记、第三方推荐人的说明……加上一份结构化问卷，作为脚本设计的真实底料。
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* 左：结构化问卷 */}
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="font-serif text-base">结构化问卷</CardTitle>
              <CardDescription>
                七个字段，把零散的预沟通信息压缩为可调用的访谈底料。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {QUESTIONNAIRE_FIELDS.map(({ key, label, hint }) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`q-${key}`}>{label}</Label>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                  <Textarea
                    id={`q-${key}`}
                    value={questionnaire[key]}
                    onChange={(e) => updateQ(key, e.target.value)}
                    rows={2}
                    placeholder=""
                    data-testid={`textarea-q-${key}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 右：多轮材料库 */}
          <div className="space-y-6">
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="font-serif text-base">添加材料</CardTitle>
                <CardDescription>
                  把任何形式的预沟通痕迹粘进来。可累积添加多条。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label>类型</Label>
                  <Select value={draftType} onValueChange={(v) => setDraftType(v as PreCommType)}>
                    <SelectTrigger data-testid="select-precomm-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPE_OPTIONS.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="draft-title">标题（可选）</Label>
                  <Input
                    id="draft-title"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="例：4/15 微信对话 / 推荐人邮件"
                    data-testid="input-draft-title"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="draft-content">内容</Label>
                  <Textarea
                    id="draft-content"
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    rows={6}
                    placeholder="把聊天记录、邮件、笔记原文粘贴进来……"
                    data-testid="textarea-draft-content"
                  />
                </div>
                <Button
                  onClick={addMaterial}
                  disabled={!draftContent.trim()}
                  className="w-full"
                  data-testid="button-add-material"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  添加到材料库
                </Button>
              </CardContent>
            </Card>

            {/* 材料列表 */}
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="font-serif text-base">
                  材料库 · {materials.length} 条
                </CardTitle>
                <CardDescription>按时间倒序，最新加入的在最前。</CardDescription>
              </CardHeader>
              <CardContent>
                {materials.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-card/30 p-6 text-center text-xs text-muted-foreground">
                    还没有材料。把你能拿到的预沟通痕迹粘进来。
                  </p>
                ) : (
                  <div className="space-y-3">
                    {materials.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-md border border-border bg-card/40 p-3"
                        data-testid={`card-material-${m.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Badge variant="outline" className="mb-1.5 text-[10px]">
                              {TYPE_LABEL[m.type]}
                            </Badge>
                            <h4 className="font-serif text-sm font-semibold leading-tight">
                              {m.title}
                            </h4>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {formatDate(m.createdAt)}
                            </p>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0"
                            onClick={() => removeMaterial(m.id)}
                            data-testid={`button-delete-material-${m.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                        <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-foreground/80">
                          {m.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="mt-8 border-dashed border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="font-serif text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              AI 预沟通助手
            </CardTitle>
            <CardDescription>
              基于左侧问卷与材料库调用大模型（OpenAI 兼容接口）。需在服务器环境配置{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[10px]">OPENAI_API_KEY</code>{" "}
              或 <code className="rounded bg-muted px-1 py-0.5 text-[10px]">ORSC_OPENAI_API_KEY</code>
              ；可选 <code className="rounded bg-muted px-1 py-0.5 text-[10px]">OPENAI_BASE_URL</code>、
              <code className="rounded bg-muted px-1 py-0.5 text-[10px]">OPENAI_MODEL</code>
              （默认 gpt-4o-mini）。生成结果保存在本访谈中，可随时再次生成覆盖对应区块。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={aiBusy}
                onClick={() => aiMutation.mutate("signals")}
                data-testid="button-ai-signals"
              >
                {aiMutation.isPending && aiMutation.variables === "signals" ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Radar className="mr-2 h-3.5 w-3.5" />
                )}
                AI 信号提炼
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={aiBusy}
                onClick={() => aiMutation.mutate("domain")}
                data-testid="button-ai-domain"
              >
                {aiMutation.isPending && aiMutation.variables === "domain" ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BookOpen className="mr-2 h-3.5 w-3.5" />
                )}
                领域调查备忘
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={aiBusy}
                onClick={() => aiMutation.mutate("script")}
                data-testid="button-ai-script"
              >
                {aiMutation.isPending && aiMutation.variables === "script" ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ListOrdered className="mr-2 h-3.5 w-3.5" />
                )}
                智能选题
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={aiBusy}
                onClick={() => aiMutation.mutate("all")}
                data-testid="button-ai-all"
              >
                {aiMutation.isPending && aiMutation.variables === "all" ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-3.5 w-3.5" />
                )}
                一键生成（全部）
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              「智能选题」仅从内置问题库挑选题目 id；完成后可用下方按钮合并到「脚本」页（追加、不覆盖已有题目）。亦可先到脚本页继续手动编排。
            </p>

            {aiBundle.updatedAt > 0 && (
              <div className="rounded-lg border border-border bg-card/60">
                <Tabs defaultValue="signals" className="w-full">
                  <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-2">
                    <TabsTrigger value="signals" className="text-xs">
                      信号
                    </TabsTrigger>
                    <TabsTrigger value="domain" className="text-xs">
                      领域
                    </TabsTrigger>
                    <TabsTrigger value="script" className="text-xs">
                      选题
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="signals" className="mt-0 border-t border-border px-0 pb-0 pt-0">
                    <ScrollArea className="h-[220px] p-3">
                      <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground/90">
                        {aiBundle.signals || "（尚未生成）"}
                      </pre>
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="domain" className="mt-0 border-t border-border">
                    <ScrollArea className="h-[220px] p-3">
                      <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground/90">
                        {aiBundle.domainBrief || "（尚未生成）"}
                      </pre>
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="script" className="mt-0 border-t border-border">
                    <div className="space-y-3 p-3">
                      {aiBundle.scriptRationale ? (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">选题逻辑：</span>
                          {aiBundle.scriptRationale}
                        </p>
                      ) : null}
                      <ol className="list-decimal space-y-2 pl-4 text-xs">
                        {aiBundle.scriptQuestionIds.length === 0 ? (
                          <li className="text-muted-foreground">（尚未生成选题）</li>
                        ) : (
                          aiBundle.scriptQuestionIds.map((qid) => {
                            const q = getQuestionById(qid);
                            return (
                              <li key={qid} className="leading-relaxed">
                                <span className="font-mono text-[10px] text-muted-foreground">{qid}</span>
                                {q ? ` · ${q.question}` : ""}
                              </li>
                            );
                          })
                        )}
                      </ol>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={aiBusy || aiBundle.scriptQuestionIds.length === 0}
                        onClick={() => applyScriptMutation.mutate()}
                        data-testid="button-ai-apply-script"
                      >
                        {applyScriptMutation.isPending ? (
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        ) : null}
                        合并到访谈脚本
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
                <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
                  上次更新 {formatDate(aiBundle.updatedAt)}
                  {aiBundle.model ? ` · 模型 ${aiBundle.model}` : ""}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => setLocation(`/session/${id}/prepare`)}
            data-testid="button-back-prepare"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回准备
          </Button>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => saveMutation.mutate({ advance: false })}
              disabled={saveMutation.isPending}
              data-testid="button-save-precomm"
            >
              <Save className="mr-2 h-4 w-4" />
              保存
            </Button>
            <Button
              onClick={() => saveMutation.mutate({ advance: true })}
              disabled={saveMutation.isPending}
              data-testid="button-next-script"
            >
              进入脚本编排
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
