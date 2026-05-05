import { useEffect, useMemo, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Session, ScriptItem } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_META,
  QUESTIONS,
  type QuestionCategory,
  type QuestionTemplate,
} from "@shared/questions";
import { getFocusAreas, getScript } from "@/lib/format";
import {
  ArrowRight,
  Plus,
  Save,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Wand2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Script() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });

  const [scriptItems, setScriptItems] = useState<ScriptItem[]>([]);
  const [showLibrary, setShowLibrary] = useState(true);
  const [activeCategory, setActiveCategory] = useState<QuestionCategory>("life_journey");
  const [customQuestion, setCustomQuestion] = useState("");

  const focus = session ? getFocusAreas(session) : [];

  useEffect(() => {
    if (session) {
      const existing = getScript(session);
      setScriptItems(existing);
      if (focus.length > 0) {
        setActiveCategory(focus[0] as QuestionCategory);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  const usedIds = useMemo(() => new Set(scriptItems.map((s) => s.questionId)), [scriptItems]);

  const addQuestion = (q: QuestionTemplate) => {
    if (usedIds.has(q.id)) return;
    setScriptItems((prev) => [
      ...prev,
      {
        questionId: q.id,
        category: q.category,
        question: q.question,
        note: q.intent + (q.followUps?.length ? "\n深化：" + q.followUps.join(" / ") : ""),
        isCustom: false,
      },
    ]);
  };

  const addCustom = () => {
    const text = customQuestion.trim();
    if (!text) return;
    setScriptItems((prev) => [
      ...prev,
      {
        questionId: `custom-${Date.now()}`,
        category: activeCategory,
        question: text,
        note: "",
        isCustom: true,
      },
    ]);
    setCustomQuestion("");
  };

  const removeItem = (idx: number) => {
    setScriptItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setScriptItems((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const updateNote = (idx: number, note: string) => {
    setScriptItems((prev) => prev.map((s, i) => (i === idx ? { ...s, note } : s)));
  };

  // 智能推荐：从聚焦主题中各取 2-3 题，按推荐顺序排列
  const autoRecommend = () => {
    const recipe: { cat: QuestionCategory; count: number }[] = [];
    if (focus.includes("life_journey")) recipe.push({ cat: "life_journey", count: 2 });
    if (focus.includes("collisions")) recipe.push({ cat: "collisions", count: 3 });
    if (focus.includes("core_traits")) recipe.push({ cat: "core_traits", count: 3 });
    if (focus.includes("system_view")) recipe.push({ cat: "system_view", count: 2 });

    const items: ScriptItem[] = [];
    const used = new Set(scriptItems.map((s) => s.questionId));
    recipe.forEach(({ cat, count }) => {
      const pool = QUESTIONS.filter((q) => q.category === cat && !used.has(q.id));
      pool.slice(0, count).forEach((q) => {
        used.add(q.id);
        items.push({
          questionId: q.id,
          category: q.category,
          question: q.question,
          note: q.intent + (q.followUps?.length ? "\n深化：" + q.followUps.join(" / ") : ""),
          isCustom: false,
        });
      });
    });
    // 末尾追加 1-2 个收束问题
    QUESTIONS.filter((q) => q.category === "closing")
      .slice(0, 2)
      .forEach((q) => {
        if (!used.has(q.id)) {
          items.push({
            questionId: q.id,
            category: q.category,
            question: q.question,
            note: q.intent,
            isCustom: false,
          });
        }
      });
    setScriptItems((prev) => [...prev, ...items]);
    toast({ title: "已推荐脚本", description: `加入 ${items.length} 个问题。` });
  };

  const saveMutation = useMutation({
    mutationFn: async (advance: boolean) => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        generatedScript: JSON.stringify(scriptItems),
        status: advance ? "interviewing" : session?.status || "scripting",
      });
      return { advance, session: (await res.json()) as Session };
    },
    onSuccess: ({ advance }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      if (advance) {
        setLocation(`/session/${id}/interview`);
      } else {
        toast({ title: "已保存", description: "脚本已保存。" });
      }
    },
  });

  if (isLoading || !session) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-muted-foreground">
          加载中……
        </div>
      </AppShell>
    );
  }

  const categoriesToShow: QuestionCategory[] =
    focus.length > 0
      ? ([...focus, "system_view", "closing"] as QuestionCategory[]).filter(
          (v, i, a) => a.indexOf(v) === i,
        )
      : (["life_journey", "collisions", "core_traits", "system_view", "closing"] as QuestionCategory[]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
              Stage 02 · Scripting
            </p>
            <h1 className="font-serif text-xl font-semibold">编排你的访谈脚本</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              脚本不是镣铐，是一个备选的航道。访谈中请允许自己跟随当下出现的真实——「此刻共舞」永远优先于按部就班。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={autoRecommend}
              disabled={focus.length === 0}
              data-testid="button-auto-recommend"
            >
              <Wand2 className="mr-1.5 h-3.5 w-3.5" />
              智能推荐
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowLibrary((s) => !s)}
              data-testid="button-toggle-library"
            >
              {showLibrary ? (
                <>
                  <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                  隐藏问题库
                </>
              ) : (
                <>
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  显示问题库
                </>
              )}
            </Button>
          </div>
        </header>

        <div className={`grid gap-6 ${showLibrary ? "lg:grid-cols-[1fr_1.1fr]" : "grid-cols-1"}`}>
          {/* 问题库 */}
          {showLibrary && (
            <Card className="self-start lg:sticky lg:top-24">
              <CardHeader className="pb-3">
                <CardTitle className="font-serif text-base">问题库</CardTitle>
                <CardDescription>点击加号将问题加入脚本。</CardDescription>
              </CardHeader>
              <CardContent>
                {/* 类别 tabs */}
                <div className="mb-4 flex flex-wrap gap-1">
                  {categoriesToShow.map((cat) => {
                    const meta = CATEGORY_META[cat];
                    return (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`hover-elevate rounded-md px-2.5 py-1 text-xs font-medium ${
                          activeCategory === cat
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        }`}
                        data-testid={`tab-cat-${cat}`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {QUESTIONS.filter((q) => q.category === activeCategory).map((q) => {
                    const used = usedIds.has(q.id);
                    return (
                      <div
                        key={q.id}
                        className={`rounded-md border p-3 ${
                          used ? "border-border/40 bg-muted/40 opacity-60" : "border-border bg-card"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Badge variant="outline" className="text-[10px]">
                            {q.subTheme}
                          </Badge>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            onClick={() => addQuestion(q)}
                            disabled={used}
                            data-testid={`button-add-${q.id}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed">{q.question}</p>
                        <p className="mt-2 text-xs italic text-muted-foreground">
                          意图：{q.intent}
                        </p>
                        {q.orscLens && (
                          <p className="mt-1 rounded border-l-2 border-primary/60 bg-primary/5 px-2 py-1 text-[11px] text-foreground/80">
                            ORSC · {q.orscLens}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* 自定义问题 */}
                <div className="mt-6 rounded-md border border-dashed border-border bg-muted/30 p-3">
                  <p className="mb-2 text-xs font-semibold">添加自定义问题</p>
                  <Input
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder={`此问题将归入「${CATEGORY_META[activeCategory].label}」`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addCustom();
                    }}
                    data-testid="input-custom-question"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2 w-full"
                    onClick={addCustom}
                    disabled={!customQuestion.trim()}
                    data-testid="button-add-custom"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    加入脚本
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 当前脚本 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">当前脚本</CardTitle>
              <CardDescription>
                共 <span className="font-semibold text-foreground">{scriptItems.length}</span> 个问题。可上下排序、写入私人备注。
              </CardDescription>
            </CardHeader>
            <CardContent>
              {scriptItems.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 text-primary/60" />
                  脚本还是空的。点击「智能推荐」由系统基于你选定的聚焦主题自动编排，或从左侧问题库手动挑选。
                </div>
              ) : (
                <ol className="space-y-3">
                  {scriptItems.map((item, idx) => {
                    const meta = CATEGORY_META[item.category as QuestionCategory];
                    return (
                      <li
                        key={`${item.questionId}-${idx}`}
                        className="rounded-md border border-border bg-card p-3"
                        data-testid={`script-item-${idx}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {meta?.label}
                            </Badge>
                            {item.isCustom && (
                              <Badge variant="secondary" className="text-[10px]">
                                自定义
                              </Badge>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={() => moveItem(idx, -1)}
                              disabled={idx === 0}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={() => moveItem(idx, 1)}
                              disabled={idx === scriptItems.length - 1}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={() => removeItem(idx)}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed">{item.question}</p>
                        <Textarea
                          value={item.note}
                          onChange={(e) => updateNote(idx, e.target.value)}
                          rows={2}
                          placeholder="教练备注：意图、可能的深化、ORSC 视角提示……"
                          className="mt-2 resize-none text-xs"
                          data-testid={`script-note-${idx}`}
                        />
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => saveMutation.mutate(false)}
            disabled={saveMutation.isPending}
            data-testid="button-save-script"
          >
            <Save className="mr-2 h-4 w-4" />
            保存脚本
          </Button>
          <Button
            onClick={() => saveMutation.mutate(true)}
            disabled={saveMutation.isPending || scriptItems.length === 0}
            data-testid="button-start-interview"
          >
            开始访谈
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
