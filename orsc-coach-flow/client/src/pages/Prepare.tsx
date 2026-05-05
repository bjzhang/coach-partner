import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CATEGORY_META, type QuestionCategory } from "@shared/questions";
import { getFocusAreas, SCHOOL_LABELS } from "@/lib/format";
import { ArrowRight, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FOCUS_OPTIONS: QuestionCategory[] = [
  "life_journey",
  "collisions",
  "core_traits",
  "system_view",
];

export default function Prepare() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [systemContext, setSystemContext] = useState("");
  const [background, setBackground] = useState("");
  const [intentions, setIntentions] = useState("");
  const [focus, setFocus] = useState<string[]>([]);
  const [focusFrameworks, setFocusFrameworks] = useState<string[]>([]);
  const [focusEmphasis, setFocusEmphasis] = useState("");

  useEffect(() => {
    if (session) {
      setName(session.intervieweeName === "未命名访谈" ? "" : session.intervieweeName);
      setRole(session.intervieweeRole || "");
      setSystemContext(session.systemContext || "");
      setBackground(session.intervieweeBackground || "");
      setIntentions(session.intentions || "");
      setFocus(getFocusAreas(session));
      try {
        const ff = session.focusFrameworks ? JSON.parse(session.focusFrameworks) : [];
        setFocusFrameworks(Array.isArray(ff) ? ff : []);
      } catch {
        setFocusFrameworks([]);
      }
      setFocusEmphasis(session.focusEmphasis || "");
    }
  }, [session]);

  const saveMutation = useMutation({
    mutationFn: async (advance: boolean) => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        intervieweeName: name.trim() || "未命名访谈",
        intervieweeRole: role,
        systemContext,
        intervieweeBackground: background,
        intentions,
        focusAreas: JSON.stringify(focus),
        focusFrameworks: JSON.stringify(focusFrameworks),
        focusEmphasis,
        status: advance ? "scripting" : session?.status || "preparing",
      });
      return { advance, session: (await res.json()) as Session };
    },
    onSuccess: ({ advance }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      if (advance) {
        setLocation(`/session/${id}/precomm`);
      } else {
        toast({ title: "已保存", description: "准备资料已记录。" });
      }
    },
  });

  const toggleFocus = (cat: string) => {
    setFocus((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const toggleFramework = (key: string) => {
    setFocusFrameworks((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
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

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-8">
          <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
            Stage 01 · Preparation
          </p>
          <h1 className="font-serif text-xl font-semibold">访谈前的准备</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            在拨开第一个问题之前，先让自己沉下来。受访者是谁？Ta 站在什么样的关系系统中？
            你这一次访谈的真正意图是什么？这些信息会塑造下一步的脚本走向。
          </p>
        </header>

        <div className="space-y-6">
          {/* 受访者基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">受访者基本信息</CardTitle>
              <CardDescription>了解 Ta 是谁，从哪里来。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name">姓名 / 称呼</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例：林之 / Z"
                    data-testid="input-name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="role">身份 / 角色</Label>
                  <Input
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="例：产品经理 · 团队负责人"
                    data-testid="input-role"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="system">所处的关系系统</Label>
                <Input
                  id="system"
                  value={systemContext}
                  onChange={(e) => setSystemContext(e.target.value)}
                  placeholder="例：跨部门工作小组 / 三代同堂家庭 / 创业合伙人三人组"
                  data-testid="input-system"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bg">背景叙述</Label>
                <Textarea
                  id="bg"
                  rows={4}
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  placeholder="Ta 当下的处境、最近发生的事、显著的张力点、你已经知道的关键信息……"
                  data-testid="input-background"
                />
              </div>
            </CardContent>
          </Card>

          {/* 教练意图 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">教练意图</CardTitle>
              <CardDescription>
                <span className="italic">不是结果导向，而是「我希望此刻发生什么」。</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={4}
                value={intentions}
                onChange={(e) => setIntentions(e.target.value)}
                placeholder="例：我希望今天 Ta 能听见自己被压抑的那个声音；我希望我们一起看见这个家庭系统中真正的「第三实体」想要什么……"
                data-testid="input-intentions"
              />
            </CardContent>
          </Card>

          {/* 本次侧重点 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">本次访谈的侧重</CardTitle>
              <CardDescription>
                从你的教练档案中，选择本次主要调用哪几个流派的视角。可多选，也可不选。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {Object.entries(SCHOOL_LABELS).map(([k, label]) => {
                  const active = focusFrameworks.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleFramework(k)}
                      className={`hover-elevate rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card/40 text-foreground"
                      }`}
                      data-testid={`chip-framework-${k}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emphasis">本次侧重点描述</Label>
                <Textarea
                  id="emphasis"
                  rows={3}
                  value={focusEmphasis}
                  onChange={(e) => setFocusEmphasis(e.target.value)}
                  placeholder="例如：这次我想以 Gestalt 空椅为主，添加一点 ORSC 的边缘声音探寻……"
                  data-testid="input-emphasis"
                />
              </div>
            </CardContent>
          </Card>

          {/* 聚焦主题 */}
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">本次聚焦的主题</CardTitle>
              <CardDescription>
                选择 1–3 个主题——下一步会基于此从问题库中智能编排访谈脚本。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {FOCUS_OPTIONS.map((c) => {
                  const meta = CATEGORY_META[c];
                  const checked = focus.includes(c);
                  return (
                    <label
                      key={c}
                      className={`hover-elevate cursor-pointer rounded-lg border p-4 transition-colors ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card/40"
                      }`}
                      data-testid={`focus-${c}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleFocus(c)}
                          className="mt-0.5"
                        />
                        <div>
                          <div className="font-serif font-semibold">{meta.label}</div>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {meta.description}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => saveMutation.mutate(false)}
            disabled={saveMutation.isPending}
            data-testid="button-save"
          >
            <Save className="mr-2 h-4 w-4" />
            保存
          </Button>
          <Button
            onClick={() => saveMutation.mutate(true)}
            disabled={saveMutation.isPending || !name.trim() || focus.length === 0}
            data-testid="button-next"
          >
            进入预沟通中心
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
