import type {
  Session, ScriptItem, InterviewResponse, Commitment, CoachProfile,
  PreCommEntry, PreCommQuestionnaire, PreCommAiBundle,
  KnowledgeVenn, JourneyGraph, RelationshipMap,
} from "@shared/schema";
import { CATEGORY_META } from "@shared/questions";

export function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getScript(s: Session): ScriptItem[] {
  return safeParse<ScriptItem[]>(s.generatedScript, []);
}
export function getResponses(s: Session): InterviewResponse[] {
  return safeParse<InterviewResponse[]>(s.responses, []);
}
export function getCommitments(s: Session): Commitment[] {
  return safeParse<Commitment[]>(s.intervieweeCommitments, []);
}
export function getFollowUps(s: Session): string[] {
  return safeParse<string[]>(s.coachFollowUps, []);
}
export function getFocusAreas(s: Session): string[] {
  return safeParse<string[]>(s.focusAreas, []);
}
export function getFocusFrameworks(s: Session): string[] {
  return safeParse<string[]>(s.focusFrameworks, []);
}
export function getPreCommMaterials(s: Session): PreCommEntry[] {
  return safeParse<PreCommEntry[]>(s.preCommMaterials, []);
}
export function getPreCommQuestionnaire(s: Session): PreCommQuestionnaire {
  return getPreCommQuestionnaireSafe(s);
}
export function getIntervieweeKeywords(s: Session): string[] {
  return safeParse<string[]>(s.intervieweeDomainKeywords, []);
}
export function getKnowledgeVenn(s: Session): KnowledgeVenn {
  const parsed = safeParse<Partial<KnowledgeVenn>>(s.knowledgeVenn, {});
  return {
    coachKnowledge: parsed.coachKnowledge ?? [],
    intervieweeKnowledge: parsed.intervieweeKnowledge ?? [],
    sharedKnowledge: parsed.sharedKnowledge ?? [],
    coachOnlyNotes: parsed.coachOnlyNotes ?? "",
    intervieweeOnlyNotes: parsed.intervieweeOnlyNotes ?? "",
    thirdEntityNotes: parsed.thirdEntityNotes ?? "",
    edgeVoices: parsed.edgeVoices ?? "",
  };
}
export function getJourneyGraph(s: Session): JourneyGraph {
  const parsed = safeParse<Partial<JourneyGraph>>(s.journeyGraph, {});
  return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] };
}
export function getRelationshipMap(s: Session): RelationshipMap {
  const parsed = safeParse<Partial<RelationshipMap>>(s.relationshipMap, {});
  return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] };
}
export function getPreCommQuestionnaireSafe(s: Session): PreCommQuestionnaire {
  const parsed = safeParse<Partial<PreCommQuestionnaire>>(s.preCommQuestionnaire, {});
  return {
    motivation: parsed.motivation ?? "",
    mainTopics: parsed.mainTopics ?? "",
    stuckPoints: parsed.stuckPoints ?? "",
    expectations: parsed.expectations ?? "",
    concerns: parsed.concerns ?? "",
    context: parsed.context ?? "",
    recentEvents: parsed.recentEvents ?? "",
  };
}

export function getPreCommAiBundle(s: Session): PreCommAiBundle {
  const parsed = safeParse<Partial<PreCommAiBundle>>(s.preCommAiBundle, {});
  return {
    signals: parsed.signals ?? "",
    domainBrief: parsed.domainBrief ?? "",
    scriptQuestionIds: Array.isArray(parsed.scriptQuestionIds)
      ? parsed.scriptQuestionIds.filter((x): x is string => typeof x === "string")
      : [],
    scriptRationale: parsed.scriptRationale ?? "",
    updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
    model: typeof parsed.model === "string" ? parsed.model : undefined,
  };
}

export const EMPTY_QUESTIONNAIRE: PreCommQuestionnaire = {
  motivation: "", mainTopics: "", stuckPoints: "",
  expectations: "", concerns: "", context: "", recentEvents: "",
};
export const EMPTY_VENN: KnowledgeVenn = {
  coachKnowledge: [], intervieweeKnowledge: [], sharedKnowledge: [],
  coachOnlyNotes: "", intervieweeOnlyNotes: "",
  thirdEntityNotes: "", edgeVoices: "",
};
export const EMPTY_JOURNEY: JourneyGraph = { nodes: [], edges: [] };
export const EMPTY_RELATIONSHIP: RelationshipMap = { nodes: [], edges: [] };

export function getCoachKeywords(p: CoachProfile | undefined): string[] {
  if (!p) return [];
  return safeParse<string[]>(p.domainKeywords, []);
}
export function getCoachSchools(p: CoachProfile | undefined): string[] {
  if (!p) return [];
  return safeParse<string[]>(p.schools, []);
}
export function getCoachExpertise(p: CoachProfile | undefined): string[] {
  if (!p) return [];
  return safeParse<string[]>(p.expertise, []);
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

export function statusLabel(status: string) {
  switch (status) {
    case "preparing": return "准备中";
    case "scripting": return "脚本编排";
    case "interviewing": return "进行访谈";
    case "summary": return "总结整合";
    case "completed": return "已完成";
    default: return status;
  }
}

export const SCHOOL_LABELS: Record<string, string> = {
  "co-active": "共创式（Co-Active）",
  "orsc": "ORSC 系统教练",
  "gestalt": "格式塔（Gestalt）",
  "psychoanalytic": "精神分析",
  "narrative": "叙事疗法",
  "somatic": "身体取向",
  "ifs": "内在家庭系统（IFS）",
  "systemic": "系统排列",
  "nlp": "NLP",
  "icf": "ICF 通用",
};

export function buildMarkdownReport(s: Session, profile?: CoachProfile) {
  const script = getScript(s);
  const responses = getResponses(s);
  const commitments = getCommitments(s);
  const followUps = getFollowUps(s);
  const focusAreas = getFocusAreas(s);
  const focusFrameworks = getFocusFrameworks(s);
  const preComm = getPreCommMaterials(s);
  const ques = getPreCommQuestionnaire(s);
  const aiPre = getPreCommAiBundle(s);
  const hasAiPre =
    aiPre.updatedAt > 0 &&
    (aiPre.signals.trim() || aiPre.domainBrief.trim() || aiPre.scriptQuestionIds.length > 0);
  const venn = getKnowledgeVenn(s);
  const rel = getRelationshipMap(s);
  const journey = getJourneyGraph(s);
  const intervieweeKeywords = getIntervieweeKeywords(s);

  const lines: string[] = [];
  lines.push(`# 教练访谈记录 · ${s.intervieweeName}`);
  lines.push("");
  lines.push(`> 创建于 ${formatDate(s.createdAt)} · 最后更新 ${formatDate(s.updatedAt)}`);
  lines.push("");

  // 0. 教练背景
  if (profile && (profile.name || getCoachSchools(profile).length || profile.bio)) {
    lines.push("## 〇、教练背景");
    if (profile.name) lines.push(`- **姓名**：${profile.name}`);
    const schools = getCoachSchools(profile);
    if (schools.length) {
      lines.push(
        `- **流派**：${schools.map((k) => SCHOOL_LABELS[k] || k).join(" · ")}`,
      );
    }
    const exp = getCoachExpertise(profile);
    if (exp.length) lines.push(`- **专长**：${exp.join(" · ")}`);
    if (profile.signatureFrameworks)
      lines.push(`- **惯用框架**：${profile.signatureFrameworks}`);
    if (profile.questioningStyle)
      lines.push(`- **提问风格**：${profile.questioningStyle}`);
    if (profile.blindSpots)
      lines.push(`- **自觉盲区**：${profile.blindSpots}`);
    if (focusFrameworks.length)
      lines.push(
        `- **本次访谈侧重流派**：${focusFrameworks.map((k) => SCHOOL_LABELS[k] || k).join(" · ")}`,
      );
    if (s.focusEmphasis) {
      lines.push("");
      lines.push(`**本次访谈侧重点**：${s.focusEmphasis}`);
    }
    lines.push("");
  }

  // 一、受访者背景
  lines.push("## 一、受访者背景");
  lines.push(`- **姓名**：${s.intervieweeName}`);
  if (s.intervieweeRole) lines.push(`- **身份 / 角色**：${s.intervieweeRole}`);
  if (s.systemContext) lines.push(`- **所处的关系系统**：${s.systemContext}`);
  if (intervieweeKeywords.length)
    lines.push(`- **领域关键词**：${intervieweeKeywords.join(" · ")}`);
  if (s.intervieweeBackground) {
    lines.push("");
    lines.push("**背景叙述**：");
    lines.push("");
    lines.push(s.intervieweeBackground);
  }
  lines.push("");

  // 二、预沟通摘要
  const hasQues = Object.values(ques).some((v) => v && v.trim());
  if (hasQues || preComm.length || hasAiPre) {
    lines.push("## 二、预沟通摘要");
    if (hasQues) {
      lines.push("");
      lines.push("### 结构化问卷");
      const qFields: Array<[keyof PreCommQuestionnaire, string]> = [
        ["motivation", "来意"],
        ["mainTopics", "主话题"],
        ["stuckPoints", "卡点"],
        ["expectations", "期待"],
        ["concerns", "担忧"],
        ["context", "当前情境"],
        ["recentEvents", "近期关键事件"],
      ];
      qFields.forEach(([key, label]) => {
        if (ques[key]?.trim()) {
          lines.push(`- **${label}**：${ques[key]}`);
        }
      });
      lines.push("");
    }
    if (preComm.length) {
      lines.push("### 预沟通材料");
      lines.push("");
      preComm.forEach((m, i) => {
        lines.push(`#### ${i + 1}. ${m.title}（${m.type}）`);
        lines.push("");
        lines.push(m.content);
        lines.push("");
      });
    }
    if (hasAiPre) {
      lines.push("### AI 预沟通提炼");
      lines.push("");
      if (aiPre.signals.trim()) {
        lines.push("#### 信号提炼");
        lines.push("");
        lines.push(aiPre.signals.trim());
        lines.push("");
      }
      if (aiPre.domainBrief.trim()) {
        lines.push("#### 领域调查备忘");
        lines.push("");
        lines.push(aiPre.domainBrief.trim());
        lines.push("");
      }
      if (aiPre.scriptQuestionIds.length) {
        lines.push("#### 推荐库内题目顺序");
        lines.push("");
        if (aiPre.scriptRationale.trim()) {
          lines.push(`*${aiPre.scriptRationale.trim()}*`);
          lines.push("");
        }
        aiPre.scriptQuestionIds.forEach((id, i) => {
          lines.push(`${i + 1}. \`${id}\``);
        });
        lines.push("");
      }
    }
  }

  // 三、教练意图与聚焦
  if (s.intentions || focusAreas.length) {
    lines.push("## 三、教练意图与聚焦");
    if (s.intentions) {
      lines.push("");
      lines.push(s.intentions);
      lines.push("");
    }
    if (focusAreas.length) {
      lines.push(
        `**聚焦主题**：${focusAreas
          .map((f) => CATEGORY_META[f as keyof typeof CATEGORY_META]?.label || f)
          .join(" · ")}`,
      );
      lines.push("");
    }
  }

  // 四、访谈脚本
  if (script.length) {
    lines.push("## 四、访谈脚本");
    lines.push("");
    script.forEach((q, i) => {
      lines.push(
        `### ${i + 1}. [${CATEGORY_META[q.category as keyof typeof CATEGORY_META]?.label || q.category}] ${q.question}`,
      );
      if (q.note) lines.push(`> 教练备注：${q.note}`);
      lines.push("");
    });
  }

  // 五、访谈记录
  if (responses.length) {
    lines.push("## 五、访谈记录");
    lines.push("");
    responses.forEach((r, i) => {
      lines.push(`### ${i + 1}. ${r.question}`);
      lines.push(
        `**类别**：${CATEGORY_META[r.category as keyof typeof CATEGORY_META]?.label || r.category}`,
      );
      lines.push("");
      lines.push("**受访者回答**：");
      lines.push("");
      lines.push(r.answer || "_（未记录）_");
      lines.push("");
      if (r.observations) {
        lines.push("**教练观察**：");
        lines.push("");
        lines.push(r.observations);
        lines.push("");
      }
      const tags: string[] = [];
      if (r.energy) tags.push(`能量：${r.energy}`);
      if (r.signals?.length) tags.push(`系统信号：${r.signals.join(" · ")}`);
      if (tags.length) {
        lines.push(`> ${tags.join(" ｜ ")}`);
        lines.push("");
      }
    });
  }

  // 六、知识背景图概要
  const hasVenn =
    venn.coachKnowledge.length || venn.intervieweeKnowledge.length ||
    venn.sharedKnowledge.length || venn.coachOnlyNotes ||
    venn.intervieweeOnlyNotes || venn.thirdEntityNotes;
  if (hasVenn) {
    lines.push("## 六、知识背景互动图");
    lines.push("");
    if (venn.coachKnowledge.length)
      lines.push(`- **教练领域**：${venn.coachKnowledge.join(" · ")}`);
    if (venn.intervieweeKnowledge.length)
      lines.push(`- **受访者领域**：${venn.intervieweeKnowledge.join(" · ")}`);
    if (venn.sharedKnowledge.length)
      lines.push(`- **共识区**：${venn.sharedKnowledge.join(" · ")}`);
    if (venn.coachOnlyNotes) {
      lines.push("");
      lines.push(`**教练侧势能（受访者盲区）**：${venn.coachOnlyNotes}`);
    }
    if (venn.intervieweeOnlyNotes) {
      lines.push("");
      lines.push(`**受访者侧势能（教练保持谦逊）**：${venn.intervieweeOnlyNotes}`);
    }
    if (venn.thirdEntityNotes) {
      lines.push("");
      lines.push(`**第三实体浮现**：${venn.thirdEntityNotes}`);
    }
    if (venn.edgeVoices) {
      lines.push("");
      lines.push(`**边缘声音**：${venn.edgeVoices}`);
    }
    lines.push("");
  }

  // 七、关系系统地图
  if (rel.nodes.length) {
    lines.push("## 七、关系系统地图");
    lines.push("");
    lines.push(`**节点（${rel.nodes.length}）**：`);
    rel.nodes.forEach((n) => {
      const kind = nodeKindLabel(n.kind);
      lines.push(`- [${kind}] ${n.label}${n.note ? ` — ${n.note}` : ""}`);
    });
    if (rel.edges.length) {
      lines.push("");
      lines.push(`**关系连线（${rel.edges.length}）**：`);
      rel.edges.forEach((e) => {
        const sn = rel.nodes.find((n) => n.id === e.source)?.label || e.source;
        const tn = rel.nodes.find((n) => n.id === e.target)?.label || e.target;
        lines.push(
          `- ${sn} ↔ ${tn}：${e.label || "未命名"}（张力 ${e.tension}/5${e.energy ? `，能量 ${e.energy}` : ""}）`,
        );
      });
    }
    lines.push("");
  }

  // 八、访谈路径图概要
  if (journey.nodes.length) {
    lines.push("## 八、访谈路径图概要");
    lines.push("");
    journey.nodes.forEach((n, i) => {
      lines.push(`${i + 1}. [${n.kind}] ${n.label}${n.note ? ` — ${n.note}` : ""}`);
    });
    if (journey.edges.length) {
      lines.push("");
      lines.push("**分支条件**：");
      journey.edges.forEach((e) => {
        const sn = journey.nodes.find((n) => n.id === e.source)?.label || e.source;
        const tn = journey.nodes.find((n) => n.id === e.target)?.label || e.target;
        lines.push(`- ${sn} → ${tn}${e.condition ? ` ｜ ${e.condition}` : ""}`);
      });
    }
    lines.push("");
  }

  // 九、系统观察
  if (s.systemObservations) {
    lines.push("## 九、系统层面整体观察");
    lines.push("");
    lines.push(s.systemObservations);
    lines.push("");
  }

  // 十、洞察
  if (s.insights) {
    lines.push("## 十、核心洞察");
    lines.push("");
    lines.push(s.insights);
    lines.push("");
  }

  // 十一、行动
  if (commitments.length || followUps.length) {
    lines.push("## 十一、行动计划");
    lines.push("");
    if (commitments.length) {
      lines.push("### 受访者承诺");
      lines.push("");
      commitments.forEach((c, i) => {
        lines.push(`${i + 1}. ${c.text}${c.by ? `（截止：${c.by}）` : ""}`);
      });
      lines.push("");
    }
    if (followUps.length) {
      lines.push("### 教练跟进事项");
      lines.push("");
      followUps.forEach((f, i) => {
        lines.push(`${i + 1}. ${f}`);
      });
      lines.push("");
    }
  }

  lines.push("---");
  lines.push("");
  lines.push(
    "_本记录基于 ORSC（Organization & Relationship Systems Coaching）框架与共创式教练（Co-Active Coaching）原则生成。_",
  );

  return lines.join("\n");
}

function nodeKindLabel(k: string) {
  switch (k) {
    case "person": return "人";
    case "role": return "角色";
    case "ghost_role": return "幽灵角色";
    case "system": return "系统";
    default: return k;
  }
}

export function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
