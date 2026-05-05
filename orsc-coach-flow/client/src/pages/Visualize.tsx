import { useEffect, useMemo, useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type {
  Session, CoachProfile,
  KnowledgeVenn, JourneyGraph, JourneyNode,
  RelationshipMap, RelationshipNode, RelationshipEdge,
} from "@shared/schema";
import { AppShell } from "@/components/AppShell";
import { SessionTabs } from "@/components/SessionTabs";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Save, Plus, X, Sparkles, Network, GitBranch,
} from "lucide-react";
import {
  getCoachKeywords, getIntervieweeKeywords,
  getKnowledgeVenn, getJourneyGraph, getRelationshipMap,
  EMPTY_VENN, EMPTY_JOURNEY, EMPTY_RELATIONSHIP,
} from "@/lib/format";
import { VennChart } from "@/components/viz/VennChart";
import { JourneyGraphView } from "@/components/viz/JourneyGraphView";
import { RelationshipMapView } from "@/components/viz/RelationshipMapView";
import { useToast } from "@/hooks/use-toast";

const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export default function Visualize() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["/api/sessions", id],
  });
  const { data: profile } = useQuery<CoachProfile>({
    queryKey: ["/api/coach-profile"],
  });

  const [venn, setVenn] = useState<KnowledgeVenn>(EMPTY_VENN);
  const [journey, setJourney] = useState<JourneyGraph>(EMPTY_JOURNEY);
  const [relationship, setRelationship] = useState<RelationshipMap>(EMPTY_RELATIONSHIP);

  useEffect(() => {
    if (session) {
      setVenn(getKnowledgeVenn(session));
      setJourney(getJourneyGraph(session));
      setRelationship(getRelationshipMap(session));
    }
  }, [session]);

  const coachKeywords = useMemo(() => getCoachKeywords(profile), [profile]);
  const intervieweeKeywords = useMemo(
    () => (session ? getIntervieweeKeywords(session) : []),
    [session],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/sessions/${id}`, {
        knowledgeVenn: JSON.stringify(venn),
        journeyGraph: JSON.stringify(journey),
        relationshipMap: JSON.stringify(relationship),
      });
      return (await res.json()) as Session;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", id] });
      toast({ title: "已保存", description: "可视化数据已更新。" });
    },
  });

  const syncFromArchives = () => {
    const intervieweeSet = new Set(intervieweeKeywords);
    const coachSet = new Set(coachKeywords);
    const shared = coachKeywords.filter((k) => intervieweeSet.has(k));
    setVenn({
      ...venn,
      coachKnowledge: coachKeywords,
      intervieweeKnowledge: intervieweeKeywords,
      sharedKnowledge: Array.from(new Set([...venn.sharedKnowledge, ...shared])),
    });
    toast({
      title: "已同步",
      description: `从教练档案与受访者准备表同步 ${coachSet.size + intervieweeSet.size} 个关键词。`,
    });
  };

  if (isLoading || !session) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl px-6 py-12 text-sm text-muted-foreground">加载中……</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <SessionTabs sessionId={id} />

        <header className="mb-6">
          <p className="mb-1 text-xs uppercase tracking-[0.2em] text-primary">
            Visualization · 可视化中心
          </p>
          <h1 className="font-serif text-xl font-semibold">三视图 · 把系统画出来</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            访谈不只是言语的交换，更是两套知识地图的相遇。这里有三张图：双方的知识背景重叠图、本次访谈的流程分叉图、以及受访者所在关系系统的张力地图。访谈前用前两张做准备，访谈中和访谈后用第三张沉淀洞察。
          </p>
        </header>

        <Tabs defaultValue="venn" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="venn" data-testid="tab-venn">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              知识背景
            </TabsTrigger>
            <TabsTrigger value="journey" data-testid="tab-journey">
              <GitBranch className="mr-1.5 h-3.5 w-3.5" />
              流程分叉
            </TabsTrigger>
            <TabsTrigger value="relationship" data-testid="tab-relationship">
              <Network className="mr-1.5 h-3.5 w-3.5" />
              关系系统
            </TabsTrigger>
          </TabsList>

          <TabsContent value="venn" className="space-y-6">
            <VennEditor
              data={venn}
              onChange={setVenn}
              coachKeywords={coachKeywords}
              intervieweeKeywords={intervieweeKeywords}
              onSync={syncFromArchives}
            />
          </TabsContent>

          <TabsContent value="journey" className="space-y-6">
            <JourneyEditor data={journey} onChange={setJourney} />
          </TabsContent>

          <TabsContent value="relationship" className="space-y-6">
            <RelationshipEditor data={relationship} onChange={setRelationship} />
          </TabsContent>
        </Tabs>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            data-testid="button-save-viz"
          >
            <Save className="mr-2 h-4 w-4" />
            保存可视化
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Venn Editor ──────────────────────────────────────────
function VennEditor({
  data,
  onChange,
  coachKeywords,
  intervieweeKeywords,
  onSync,
}: {
  data: KnowledgeVenn;
  onChange: (v: KnowledgeVenn) => void;
  coachKeywords: string[];
  intervieweeKeywords: string[];
  onSync: () => void;
}) {
  const [coachInput, setCoachInput] = useState("");
  const [intervieweeInput, setIntervieweeInput] = useState("");
  const [sharedInput, setSharedInput] = useState("");

  const addTo = (key: keyof KnowledgeVenn, value: string) => {
    if (!value.trim()) return;
    const arr = data[key] as string[];
    if (arr.includes(value.trim())) return;
    onChange({ ...data, [key]: [...arr, value.trim()] });
  };

  const removeFrom = (key: keyof KnowledgeVenn, value: string) => {
    const arr = data[key] as string[];
    onChange({ ...data, [key]: arr.filter((x) => x !== value) });
  };

  return (
    <>
      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="font-serif text-base">知识背景互动图</CardTitle>
            <CardDescription>
              把双方知识地图叠在一起：交集是「可以放心引用」的共识区；左右独有部分是「知识势能」——
              要么你需要谦逊聆听，要么你需要专业引导。圆外是双方碰撞中浮现的第三实体。
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onSync}
            disabled={!coachKeywords.length && !intervieweeKeywords.length}
            data-testid="button-venn-sync"
          >
            从档案同步
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border bg-card/30 p-3">
            <VennChart data={data} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <KeywordEditor
          title="教练侧关键词"
          color="primary"
          values={data.coachKnowledge}
          input={coachInput}
          setInput={setCoachInput}
          onAdd={(v) => addTo("coachKnowledge", v)}
          onRemove={(v) => removeFrom("coachKnowledge", v)}
          testIdPrefix="coach"
        />
        <KeywordEditor
          title="共识区"
          color="muted"
          values={data.sharedKnowledge}
          input={sharedInput}
          setInput={setSharedInput}
          onAdd={(v) => addTo("sharedKnowledge", v)}
          onRemove={(v) => removeFrom("sharedKnowledge", v)}
          testIdPrefix="shared"
          hint="双方都熟悉、可以快速建立共鸣的概念。"
        />
        <KeywordEditor
          title="受访者侧关键词"
          color="accent"
          values={data.intervieweeKnowledge}
          input={intervieweeInput}
          setInput={setIntervieweeInput}
          onAdd={(v) => addTo("intervieweeKnowledge", v)}
          onRemove={(v) => removeFrom("intervieweeKnowledge", v)}
          testIdPrefix="interviewee"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">教练侧势能区</CardTitle>
            <CardDescription className="text-xs">
              你拥有但受访者尚未触及的视角——什么时候介绍它合适？
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={data.coachOnlyNotes}
              onChange={(e) => onChange({ ...data, coachOnlyNotes: e.target.value })}
              rows={3}
              placeholder="例如：阴影整合的概念可能在 Ta 谈到内心冲突时引入……"
              data-testid="textarea-coach-only"
            />
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">受访者侧势能区</CardTitle>
            <CardDescription className="text-xs">
              受访者熟悉而你需要保持谦逊学习的部分——你打算怎么提问？
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={data.intervieweeOnlyNotes}
              onChange={(e) => onChange({ ...data, intervieweeOnlyNotes: e.target.value })}
              rows={3}
              placeholder="例如：Ta 在算法工程上的细节我无法判断，可以多用「这对你意味着什么」的元层提问……"
              data-testid="textarea-interviewee-only"
            />
          </CardContent>
        </Card>

        <Card className="border-border/60 md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">第三实体浮现 & 边缘声音</CardTitle>
            <CardDescription className="text-xs">
              在两套知识相遇的边界上，可能浮现出双方都未曾见过的「关系本身」——记下你的预判与观察。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={data.thirdEntityNotes}
              onChange={(e) => onChange({ ...data, thirdEntityNotes: e.target.value })}
              rows={3}
              placeholder="第三实体可能想说什么？它的需要是什么？"
              data-testid="textarea-third-entity"
            />
            <Textarea
              value={data.edgeVoices}
              onChange={(e) => onChange({ ...data, edgeVoices: e.target.value })}
              rows={2}
              placeholder="边缘声音备注：哪些声音容易被压抑？"
              data-testid="textarea-edge-voices"
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function KeywordEditor({
  title,
  color,
  values,
  input,
  setInput,
  onAdd,
  onRemove,
  testIdPrefix,
  hint,
}: {
  title: string;
  color: "primary" | "accent" | "muted";
  values: string[];
  input: string;
  setInput: (v: string) => void;
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  testIdPrefix: string;
  hint?: string;
}) {
  const colorClass =
    color === "primary"
      ? "border-primary/40 bg-primary/5"
      : color === "accent"
      ? "border-foreground/30 bg-card/40"
      : "border-border bg-card/30";
  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="font-serif text-sm">{title}</CardTitle>
        {hint && <CardDescription className="text-xs">{hint}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && (e.preventDefault(), onAdd(input), setInput(""))
            }
            placeholder="回车添加"
            data-testid={`input-${testIdPrefix}-keyword`}
          />
          <Button
            variant="outline"
            size="icon"
            type="button"
            onClick={() => {
              onAdd(input);
              setInput("");
            }}
            data-testid={`button-${testIdPrefix}-add`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className={`mt-3 min-h-[60px] rounded-md border p-2 ${colorClass}`}>
          {values.length === 0 ? (
            <p className="p-2 text-xs italic text-muted-foreground">尚未添加</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {values.map((v) => (
                <Badge
                  key={v}
                  variant="outline"
                  className="gap-1 bg-background py-0.5 pl-2 pr-1"
                >
                  {v}
                  <button
                    type="button"
                    onClick={() => onRemove(v)}
                    className="hover-elevate rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Journey Editor ─────────────────────────────────────
function JourneyEditor({
  data,
  onChange,
}: {
  data: JourneyGraph;
  onChange: (g: JourneyGraph) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nodeDraft, setNodeDraft] = useState<Partial<JourneyNode>>({
    label: "", kind: "question", note: "",
  });

  const [edgeFrom, setEdgeFrom] = useState("");
  const [edgeTo, setEdgeTo] = useState("");
  const [edgeCondition, setEdgeCondition] = useState("");

  const addNode = () => {
    if (!nodeDraft.label?.trim()) return;
    const node: JourneyNode = {
      id: newId("jn"),
      label: nodeDraft.label.trim(),
      kind: (nodeDraft.kind as JourneyNode["kind"]) || "question",
      note: nodeDraft.note?.trim() || "",
    };
    onChange({ ...data, nodes: [...data.nodes, node] });
    setNodeDraft({ label: "", kind: "question", note: "" });
  };

  const removeNode = (id: string) => {
    onChange({
      nodes: data.nodes.filter((n) => n.id !== id),
      edges: data.edges.filter((e) => e.source !== id && e.target !== id),
    });
    if (selectedId === id) setSelectedId(null);
  };

  const addEdge = () => {
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) return;
    onChange({
      ...data,
      edges: [
        ...data.edges,
        { id: newId("je"), source: edgeFrom, target: edgeTo, condition: edgeCondition },
      ],
    });
    setEdgeFrom(""); setEdgeTo(""); setEdgeCondition("");
  };

  const removeEdge = (id: string) =>
    onChange({ ...data, edges: data.edges.filter((e) => e.id !== id) });

  return (
    <>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="font-serif text-base">流程分叉图</CardTitle>
          <CardDescription>
            把访谈想成一棵树而不是一条线：每个问题节点可以根据对方的回应分叉。
            提前设计好「如果对方说 X 就走这条」的预案。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <JourneyGraphView
            graph={data}
            selectedNodeId={selectedId}
            onSelectNode={setSelectedId}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">添加节点</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label htmlFor="nd-label">节点标签</Label>
                <Input
                  id="nd-label"
                  value={nodeDraft.label || ""}
                  onChange={(e) => setNodeDraft({ ...nodeDraft, label: e.target.value })}
                  placeholder="例：识别核心议题"
                  className="mt-1.5"
                  data-testid="input-node-label"
                />
              </div>
              <div className="col-span-2">
                <Label>类型</Label>
                <Select
                  value={nodeDraft.kind || "question"}
                  onValueChange={(v) => setNodeDraft({ ...nodeDraft, kind: v as JourneyNode["kind"] })}
                >
                  <SelectTrigger className="mt-1.5" data-testid="select-node-kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="question">问题</SelectItem>
                    <SelectItem value="branch">分支</SelectItem>
                    <SelectItem value="checkpoint">检查点</SelectItem>
                    <SelectItem value="anchor">锚点</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label htmlFor="nd-note">备注</Label>
                <Textarea
                  id="nd-note"
                  rows={2}
                  value={nodeDraft.note || ""}
                  onChange={(e) => setNodeDraft({ ...nodeDraft, note: e.target.value })}
                  placeholder="提示自己的小笔记"
                  className="mt-1.5"
                  data-testid="textarea-node-note"
                />
              </div>
            </div>
            <Button onClick={addNode} className="w-full" data-testid="button-add-node">
              <Plus className="mr-2 h-4 w-4" />
              添加节点
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">连接节点</CardTitle>
            <CardDescription className="text-xs">
              在两个节点之间画一条带条件的箭头。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>起点</Label>
              <Select value={edgeFrom} onValueChange={setEdgeFrom}>
                <SelectTrigger className="mt-1.5" data-testid="select-edge-from">
                  <SelectValue placeholder="选择起点节点" />
                </SelectTrigger>
                <SelectContent>
                  {data.nodes.map((n) => (
                    <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>终点</Label>
              <Select value={edgeTo} onValueChange={setEdgeTo}>
                <SelectTrigger className="mt-1.5" data-testid="select-edge-to">
                  <SelectValue placeholder="选择终点节点" />
                </SelectTrigger>
                <SelectContent>
                  {data.nodes.map((n) => (
                    <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="ec">触发条件</Label>
              <Input
                id="ec"
                value={edgeCondition}
                onChange={(e) => setEdgeCondition(e.target.value)}
                placeholder="例：如果回答中出现「家人」"
                className="mt-1.5"
                data-testid="input-edge-condition"
              />
            </div>
            <Button
              onClick={addEdge}
              disabled={!edgeFrom || !edgeTo || edgeFrom === edgeTo}
              className="w-full"
              data-testid="button-add-edge"
            >
              <Plus className="mr-2 h-4 w-4" />
              添加连线
            </Button>
          </CardContent>
        </Card>
      </div>

      {(data.nodes.length > 0 || data.edges.length > 0) && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">节点 & 连线列表</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.nodes.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">节点</p>
                <div className="flex flex-wrap gap-2">
                  {data.nodes.map((n) => (
                    <Badge
                      key={n.id}
                      variant="outline"
                      className="gap-1.5 py-1 pl-2.5 pr-1"
                    >
                      {n.label}
                      <button
                        type="button"
                        onClick={() => removeNode(n.id)}
                        className="hover-elevate rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {data.edges.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">连线</p>
                <ul className="space-y-1.5">
                  {data.edges.map((e) => {
                    const sn = data.nodes.find((n) => n.id === e.source)?.label || e.source;
                    const tn = data.nodes.find((n) => n.id === e.target)?.label || e.target;
                    return (
                      <li
                        key={e.id}
                        className="flex items-center justify-between rounded-md border border-border/60 bg-card/40 px-2.5 py-1 text-xs"
                      >
                        <span>
                          <span className="font-medium">{sn}</span>
                          <span className="mx-1.5 text-muted-foreground">→</span>
                          <span className="font-medium">{tn}</span>
                          {e.condition && (
                            <span className="ml-2 italic text-muted-foreground">
                              ｜{e.condition}
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeEdge(e.id)}
                          className="hover-elevate rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}

// ─── Relationship Editor ─────────────────────────────────
function RelationshipEditor({
  data,
  onChange,
}: {
  data: RelationshipMap;
  onChange: (r: RelationshipMap) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nodeDraft, setNodeDraft] = useState<Partial<RelationshipNode>>({
    label: "", kind: "person", note: "",
  });

  const [edgeFrom, setEdgeFrom] = useState("");
  const [edgeTo, setEdgeTo] = useState("");
  const [edgeLabel, setEdgeLabel] = useState("");
  const [tension, setTension] = useState(3);
  const [edgeEnergy, setEdgeEnergy] = useState<RelationshipEdge["energy"]>("");

  const addNode = () => {
    if (!nodeDraft.label?.trim()) return;
    const node: RelationshipNode = {
      id: newId("rn"),
      label: nodeDraft.label.trim(),
      kind: (nodeDraft.kind as RelationshipNode["kind"]) || "person",
      note: nodeDraft.note?.trim() || "",
    };
    onChange({ ...data, nodes: [...data.nodes, node] });
    setNodeDraft({ label: "", kind: "person", note: "" });
  };

  const removeNode = (id: string) => {
    onChange({
      nodes: data.nodes.filter((n) => n.id !== id),
      edges: data.edges.filter((e) => e.source !== id && e.target !== id),
    });
    if (selectedId === id) setSelectedId(null);
  };

  const addEdge = () => {
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) return;
    onChange({
      ...data,
      edges: [
        ...data.edges,
        {
          id: newId("re"),
          source: edgeFrom,
          target: edgeTo,
          tension,
          label: edgeLabel,
          energy: edgeEnergy,
        },
      ],
    });
    setEdgeFrom(""); setEdgeTo(""); setEdgeLabel(""); setTension(3); setEdgeEnergy("");
  };

  const removeEdge = (id: string) =>
    onChange({ ...data, edges: data.edges.filter((e) => e.id !== id) });

  return (
    <>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="font-serif text-base">关系系统地图</CardTitle>
          <CardDescription>
            画出受访者所在的关系系统：人、角色、被排除的「幽灵角色」、所属的更大系统。
            连线粗细表示张力强度（1–5），颜色表示当前能量。访谈中可以随时增删节点。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RelationshipMapView
            data={data}
            selectedNodeId={selectedId}
            onSelectNode={setSelectedId}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">添加节点</CardTitle>
            <CardDescription className="text-xs">
              「幽灵角色」是系统中没人想承担、却必须有人承担的位置——例如「永远负责沟通的人」。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="rn-label">名称</Label>
              <Input
                id="rn-label"
                value={nodeDraft.label || ""}
                onChange={(e) => setNodeDraft({ ...nodeDraft, label: e.target.value })}
                placeholder="例：父亲 / 项目经理 / 「最懂事的那个」"
                className="mt-1.5"
                data-testid="input-rel-node-label"
              />
            </div>
            <div>
              <Label>类型</Label>
              <Select
                value={nodeDraft.kind || "person"}
                onValueChange={(v) => setNodeDraft({ ...nodeDraft, kind: v as RelationshipNode["kind"] })}
              >
                <SelectTrigger className="mt-1.5" data-testid="select-rel-node-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="person">人</SelectItem>
                  <SelectItem value="role">角色</SelectItem>
                  <SelectItem value="ghost_role">幽灵角色</SelectItem>
                  <SelectItem value="system">系统</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="rn-note">备注</Label>
              <Textarea
                id="rn-note"
                rows={2}
                value={nodeDraft.note || ""}
                onChange={(e) => setNodeDraft({ ...nodeDraft, note: e.target.value })}
                placeholder="这个节点对受访者意味着什么？"
                className="mt-1.5"
                data-testid="textarea-rel-node-note"
              />
            </div>
            <Button onClick={addNode} className="w-full" data-testid="button-add-rel-node">
              <Plus className="mr-2 h-4 w-4" />
              添加节点
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">添加关系</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>起点</Label>
                <Select value={edgeFrom} onValueChange={setEdgeFrom}>
                  <SelectTrigger className="mt-1.5" data-testid="select-rel-edge-from">
                    <SelectValue placeholder="选择" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.nodes.map((n) => (
                      <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>终点</Label>
                <Select value={edgeTo} onValueChange={setEdgeTo}>
                  <SelectTrigger className="mt-1.5" data-testid="select-rel-edge-to">
                    <SelectValue placeholder="选择" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.nodes.map((n) => (
                      <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="re-label">关系性质</Label>
              <Input
                id="re-label"
                value={edgeLabel}
                onChange={(e) => setEdgeLabel(e.target.value)}
                placeholder="例：依赖 / 冲突 / 支撑 / 远离"
                className="mt-1.5"
                data-testid="input-rel-edge-label"
              />
            </div>
            <div>
              <Label>张力强度：{tension} / 5</Label>
              <Slider
                value={[tension]}
                onValueChange={(v) => setTension(v[0])}
                min={1}
                max={5}
                step={1}
                className="mt-2"
                data-testid="slider-tension"
              />
            </div>
            <div>
              <Label>当前能量</Label>
              <Select
                value={edgeEnergy || "_none"}
                onValueChange={(v) => setEdgeEnergy(v === "_none" ? "" : v as RelationshipEdge["energy"])}
              >
                <SelectTrigger className="mt-1.5" data-testid="select-rel-edge-energy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">未标注</SelectItem>
                  <SelectItem value="low">低能</SelectItem>
                  <SelectItem value="neutral">中性</SelectItem>
                  <SelectItem value="rising">上升</SelectItem>
                  <SelectItem value="high">高能</SelectItem>
                  <SelectItem value="shift">转向</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={addEdge}
              disabled={!edgeFrom || !edgeTo || edgeFrom === edgeTo}
              className="w-full"
              data-testid="button-add-rel-edge"
            >
              <Plus className="mr-2 h-4 w-4" />
              添加关系
            </Button>
          </CardContent>
        </Card>
      </div>

      {(data.nodes.length > 0 || data.edges.length > 0) && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-sm">节点 & 关系列表</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.nodes.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">节点</p>
                <div className="flex flex-wrap gap-2">
                  {data.nodes.map((n) => (
                    <Badge
                      key={n.id}
                      variant="outline"
                      className="gap-1.5 py-1 pl-2.5 pr-1"
                    >
                      {n.label}
                      <button
                        type="button"
                        onClick={() => removeNode(n.id)}
                        className="hover-elevate rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {data.edges.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">关系</p>
                <ul className="space-y-1.5">
                  {data.edges.map((e) => {
                    const sn = data.nodes.find((n) => n.id === e.source)?.label || e.source;
                    const tn = data.nodes.find((n) => n.id === e.target)?.label || e.target;
                    return (
                      <li
                        key={e.id}
                        className="flex items-center justify-between rounded-md border border-border/60 bg-card/40 px-2.5 py-1 text-xs"
                      >
                        <span>
                          <span className="font-medium">{sn}</span>
                          <span className="mx-1.5 text-muted-foreground">↔</span>
                          <span className="font-medium">{tn}</span>
                          <span className="ml-2 text-muted-foreground">
                            {e.label || "未命名"}（张力 {e.tension}/5
                            {e.energy ? `，${e.energy}` : ""}）
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeEdge(e.id)}
                          className="hover-elevate rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
