import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CoachProfile } from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Save, Plus, X } from "lucide-react";
import {
  getCoachKeywords,
  getCoachSchools,
  getCoachExpertise,
  SCHOOL_LABELS,
  formatDate,
} from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

const SCHOOL_OPTIONS = Object.entries(SCHOOL_LABELS);

export default function Settings() {
  const { toast } = useToast();
  const { data: profile } = useQuery<CoachProfile>({
    queryKey: ["/api/coach-profile"],
  });

  const [name, setName] = useState("");
  const [schools, setSchools] = useState<string[]>([]);
  const [expertise, setExpertise] = useState<string[]>([]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [signatureFrameworks, setSignatureFrameworks] = useState("");
  const [questioningStyle, setQuestioningStyle] = useState("");
  const [blindSpots, setBlindSpots] = useState("");
  const [bio, setBio] = useState("");

  const [expertiseInput, setExpertiseInput] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || "");
    setSchools(getCoachSchools(profile));
    setExpertise(getCoachExpertise(profile));
    setKeywords(getCoachKeywords(profile));
    setSignatureFrameworks(profile.signatureFrameworks || "");
    setQuestioningStyle(profile.questioningStyle || "");
    setBlindSpots(profile.blindSpots || "");
    setBio(profile.bio || "");
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PUT", "/api/coach-profile", {
        name,
        schools: JSON.stringify(schools),
        expertise: JSON.stringify(expertise),
        domainKeywords: JSON.stringify(keywords),
        signatureFrameworks,
        questioningStyle,
        blindSpots,
        bio,
      });
      return (await res.json()) as CoachProfile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-profile"] });
      toast({ title: "已保存", description: "教练档案已更新。" });
    },
  });

  const toggleSchool = (k: string) =>
    setSchools((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  const addExpertise = () => {
    const v = expertiseInput.trim();
    if (v && !expertise.includes(v)) {
      setExpertise([...expertise, v]);
      setExpertiseInput("");
    }
  };
  const removeExpertise = (v: string) =>
    setExpertise(expertise.filter((x) => x !== v));

  const addKeyword = () => {
    const v = keywordsInput.trim();
    if (v && !keywords.includes(v)) {
      setKeywords([...keywords, v]);
      setKeywordsInput("");
    }
  };
  const removeKeyword = (v: string) =>
    setKeywords(keywords.filter((x) => x !== v));

  return (
    <AppShell>
      <section className="mx-auto max-w-4xl px-6 pt-10 pb-16">
        <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-primary">
          <span className="inline-block h-px w-8 bg-primary" />
          Coach Profile
        </div>
        <h1 className="font-serif text-xl font-semibold">教练档案</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          维护你作为教练的专业身份与知识地图。每次访谈都会基于这份档案，与受访者的领域形成「知识背景互动图」，帮助你看见共识区、势能区与第三实体浮现的位置。
        </p>
        {profile?.updatedAt && (
          <p className="mt-1 text-xs text-muted-foreground">
            上次更新：{formatDate(profile.updatedAt)}
          </p>
        )}

        {/* 基本信息 */}
        <Card className="mt-8 border-border/60">
          <CardHeader>
            <CardTitle className="font-serif text-base">基本信息</CardTitle>
            <CardDescription>
              你的名字与简介，会出现在导出的访谈记录中。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">姓名 / 称呼</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：张老师"
                className="mt-1.5"
                data-testid="input-coach-name"
              />
            </div>
            <div>
              <Label htmlFor="bio">教练简介</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="一段话介绍你的教练身份、风格与立场……"
                className="mt-1.5 min-h-[80px]"
                data-testid="textarea-coach-bio"
              />
            </div>
          </CardContent>
        </Card>

        {/* 流派 */}
        <Card className="mt-6 border-border/60">
          <CardHeader>
            <CardTitle className="font-serif text-base">流派与训练</CardTitle>
            <CardDescription>
              点击勾选你受过训练或工作中常用的流派（多选）。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {SCHOOL_OPTIONS.map(([k, label]) => {
                const active = schools.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleSchool(k)}
                    className={`hover-elevate rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card/40 text-foreground"
                    }`}
                    data-testid={`chip-school-${k}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 专长 */}
        <Card className="mt-6 border-border/60">
          <CardHeader>
            <CardTitle className="font-serif text-base">专长领域</CardTitle>
            <CardDescription>
              你最擅长陪伴的议题：例如「中年转型」「亲密关系」「领导力」。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                value={expertiseInput}
                onChange={(e) => setExpertiseInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addExpertise())}
                placeholder="输入后回车添加"
                data-testid="input-expertise"
              />
              <Button onClick={addExpertise} variant="outline" size="icon" data-testid="button-add-expertise">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {expertise.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {expertise.map((v) => (
                  <Badge
                    key={v}
                    variant="secondary"
                    className="gap-1.5 py-1 pl-2.5 pr-1"
                  >
                    {v}
                    <button
                      type="button"
                      onClick={() => removeExpertise(v)}
                      className="hover-elevate rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 知识地图 */}
        <Card className="mt-6 border-border/60">
          <CardHeader>
            <CardTitle className="font-serif text-base">知识地图</CardTitle>
            <CardDescription>
              你熟悉的概念、模型、术语、文献——这些会和受访者的领域关键词在
              Venn 图中比对，识别共识区与势能区。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addKeyword())}
                placeholder="例如：阴影整合、阶段X、第三实体、内部冲突……"
                data-testid="input-keyword"
              />
              <Button onClick={addKeyword} variant="outline" size="icon" data-testid="button-add-keyword">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {keywords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {keywords.map((v) => (
                  <Badge
                    key={v}
                    variant="outline"
                    className="gap-1.5 border-primary/30 bg-primary/5 py-1 pl-2.5 pr-1 text-foreground"
                  >
                    {v}
                    <button
                      type="button"
                      onClick={() => removeKeyword(v)}
                      className="hover-elevate rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 风格与盲区 */}
        <Card className="mt-6 border-border/60">
          <CardHeader>
            <CardTitle className="font-serif text-base">风格与自觉</CardTitle>
            <CardDescription>
              你的提问风格、惯用框架，以及你已经看见的自己的盲区——后者尤其重要，会在访谈中作为「教练自我提醒」浮现。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="frameworks">惯用框架</Label>
              <Textarea
                id="frameworks"
                value={signatureFrameworks}
                onChange={(e) => setSignatureFrameworks(e.target.value)}
                placeholder="例如：常用 Co-Active 四象限开场、用 Gestalt 空椅探索冲突、用 ORSC 边缘/主流二分识别张力……"
                className="mt-1.5 min-h-[70px]"
                data-testid="textarea-frameworks"
              />
            </div>
            <div>
              <Label htmlFor="style">提问风格</Label>
              <Textarea
                id="style"
                value={questioningStyle}
                onChange={(e) => setQuestioningStyle(e.target.value)}
                placeholder="例如：偏好开放性问题、留白多、不直接给建议、强调身体感受……"
                className="mt-1.5 min-h-[70px]"
                data-testid="textarea-style"
              />
            </div>
            <div>
              <Label htmlFor="blind">自觉盲区</Label>
              <Textarea
                id="blind"
                value={blindSpots}
                onChange={(e) => setBlindSpots(e.target.value)}
                placeholder="例如：容易急于下结论、对愤怒话题不太自然、不熟悉 Z 世代职场语言……"
                className="mt-1.5 min-h-[70px]"
                data-testid="textarea-blind"
              />
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 flex justify-end">
          <Button
            size="lg"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            data-testid="button-save-profile"
          >
            <Save className="mr-2 h-4 w-4" />
            {saveMutation.isPending ? "保存中…" : "保存档案"}
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
