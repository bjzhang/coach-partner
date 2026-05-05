import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_META, QUESTIONS, type QuestionCategory } from "@shared/questions";
import { PRINCIPLES } from "@/data/principles";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function Library() {
  const [tab, setTab] = useState<"questions" | "principles">("questions");

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8">
          <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">Library</p>
          <h1 className="font-serif text-xl font-semibold">问题库 · 框架原则</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            完整的 ORSC + 共创式教练资源——这里没有隐藏的内容，所有问题与原则都开放可见。你也可以在创建访谈时复用其中任意一题。
          </p>
        </header>

        <div className="mb-6 flex gap-1 rounded-lg border border-border bg-card/50 p-1 w-fit">
          <Button
            variant={tab === "questions" ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab("questions")}
            data-testid="lib-tab-questions"
          >
            访谈问题（{QUESTIONS.length}）
          </Button>
          <Button
            variant={tab === "principles" ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab("principles")}
            data-testid="lib-tab-principles"
          >
            框架原则（{PRINCIPLES.length}）
          </Button>
        </div>

        {tab === "questions" && (
          <div className="space-y-8">
            {(["life_journey", "collisions", "core_traits", "system_view", "closing"] as QuestionCategory[]).map(
              (cat) => {
                const meta = CATEGORY_META[cat];
                const items = QUESTIONS.filter((q) => q.category === cat);
                return (
                  <section key={cat}>
                    <div className="mb-3 flex items-baseline gap-2">
                      <h2 className="font-serif text-lg font-semibold">{meta.label}</h2>
                      <span className="text-xs text-muted-foreground">{meta.description}</span>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      {items.map((q) => (
                        <Card key={q.id} className="border-border/60">
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className="text-[10px]">
                                {q.subTheme}
                              </Badge>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {q.id}
                              </span>
                            </div>
                            <CardTitle className="mt-2 font-serif text-sm leading-relaxed">
                              {q.question}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 pt-0 text-xs">
                            <p>
                              <span className="font-semibold">意图：</span>
                              <span className="text-muted-foreground">{q.intent}</span>
                            </p>
                            {q.followUps && (
                              <div>
                                <p className="font-semibold">深化：</p>
                                <ul className="ml-3 list-disc space-y-0.5 text-muted-foreground">
                                  {q.followUps.map((f, i) => (
                                    <li key={i}>{f}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {q.orscLens && (
                              <p className="rounded border-l-2 border-primary/60 bg-primary/5 px-2 py-1.5 text-foreground/80">
                                <span className="font-semibold">ORSC · </span>
                                {q.orscLens}
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </section>
                );
              },
            )}
          </div>
        )}

        {tab === "principles" && (
          <div className="grid gap-4 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <Card key={p.id} className="border-border/60">
                <CardHeader>
                  <Badge variant="secondary" className="w-fit text-[10px]">
                    {p.framework}
                  </Badge>
                  <CardTitle className="mt-2 font-serif text-base">{p.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="leading-relaxed text-muted-foreground">{p.description}</p>
                  <div className="rounded-md border-l-2 border-primary bg-primary/5 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                      在访谈中
                    </p>
                    <p className="mt-1 text-xs italic">"{p.prompt}"</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">何时使用：</span>
                    {p.whenToUse}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
