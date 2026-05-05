import { z } from "zod";
import type {
  Session,
  CoachProfile,
  PreCommEntry,
  PreCommQuestionnaire,
  PreCommAiBundle,
} from "@shared/schema";
import { QUESTIONS } from "@shared/questions";

const VALID_QUESTION_IDS = new Set(QUESTIONS.map((q) => q.id));

const scriptJsonSchema = z.object({
  scriptQuestionIds: z.array(z.string()).default([]),
  scriptRationale: z.string().optional().default(""),
});

const allJsonSchema = z.object({
  signals: z.string(),
  domainBrief: z.string(),
  scriptQuestionIds: z.array(z.string()).default([]),
  scriptRationale: z.string().optional().default(""),
});

export function getOpenAiApiKey(): string | undefined {
  return process.env.OPENAI_API_KEY || process.env.ORSC_OPENAI_API_KEY;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** 合并请求体与库里的预沟通材料（请求体优先）。 */
export function resolveMaterialsForAi(session: Session, body: unknown): PreCommEntry[] {
  const fromDb = safeParseJson<PreCommEntry[]>(session.preCommMaterials, []);
  if (!body || !Array.isArray(body)) return fromDb;
  const parsed = z
    .array(
      z.object({
        id: z.string(),
        type: z.enum(["text", "chat", "email", "voice_note", "questionnaire"]),
        title: z.string(),
        content: z.string(),
        createdAt: z.number(),
      }),
    )
    .safeParse(body);
  return parsed.success ? parsed.data : fromDb;
}

export function resolveQuestionnaireForAi(
  session: Session,
  body: unknown,
): PreCommQuestionnaire {
  const base: PreCommQuestionnaire = {
    motivation: "",
    mainTopics: "",
    stuckPoints: "",
    expectations: "",
    concerns: "",
    context: "",
    recentEvents: "",
  };
  const fromDb = safeParseJson<Partial<PreCommQuestionnaire>>(session.preCommQuestionnaire, {});
  const merged: PreCommQuestionnaire = {
    motivation: fromDb.motivation ?? "",
    mainTopics: fromDb.mainTopics ?? "",
    stuckPoints: fromDb.stuckPoints ?? "",
    expectations: fromDb.expectations ?? "",
    concerns: fromDb.concerns ?? "",
    context: fromDb.context ?? "",
    recentEvents: fromDb.recentEvents ?? "",
  };
  if (!body || typeof body !== "object" || body === null) return merged;
  const p = z
    .object({
      motivation: z.string().optional(),
      mainTopics: z.string().optional(),
      stuckPoints: z.string().optional(),
      expectations: z.string().optional(),
      concerns: z.string().optional(),
      context: z.string().optional(),
      recentEvents: z.string().optional(),
    })
    .safeParse(body);
  if (!p.success) return merged;
  return { ...merged, ...p.data };
}

export function parsePreCommAiBundle(raw: string | null | undefined): PreCommAiBundle {
  if (!raw) {
    return {
      signals: "",
      domainBrief: "",
      scriptQuestionIds: [],
      scriptRationale: "",
      updatedAt: 0,
    };
  }
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    return {
      signals: typeof o.signals === "string" ? o.signals : "",
      domainBrief: typeof o.domainBrief === "string" ? o.domainBrief : "",
      scriptQuestionIds: Array.isArray(o.scriptQuestionIds)
        ? o.scriptQuestionIds.filter((x): x is string => typeof x === "string" && VALID_QUESTION_IDS.has(x))
        : [],
      scriptRationale: typeof o.scriptRationale === "string" ? o.scriptRationale : "",
      updatedAt: typeof o.updatedAt === "number" ? o.updatedAt : 0,
      model: typeof o.model === "string" ? o.model : undefined,
    };
  } catch {
    return {
      signals: "",
      domainBrief: "",
      scriptQuestionIds: [],
      scriptRationale: "",
      updatedAt: 0,
    };
  }
}

function sanitizeQuestionIds(ids: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (VALID_QUESTION_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max)}\n…（已截断）`;
}

function buildCoachSummary(c: CoachProfile): string {
  return [
    `姓名: ${c.name || "（未填）"}`,
    `流派: ${c.schools}`,
    `专长: ${c.expertise}`,
    `惯用框架: ${c.signatureFrameworks || "—"}`,
    `提问风格: ${c.questioningStyle || "—"}`,
    `盲区: ${c.blindSpots || "—"}`,
    `知识地图关键词: ${c.domainKeywords}`,
    `简介: ${truncate(c.bio || "", 1200)}`,
  ].join("\n");
}

function buildSessionPrep(s: Session): string {
  return [
    `受访者: ${s.intervieweeName}`,
    `角色/身份: ${s.intervieweeRole || "—"}`,
    `系统情境: ${truncate(s.systemContext || "", 2000)}`,
    `背景: ${truncate(s.intervieweeBackground || "", 2000)}`,
    `受访者领域关键词(JSON): ${s.intervieweeDomainKeywords}`,
    `本次意图: ${truncate(s.intentions || "", 1500)}`,
    `聚焦主题(JSON): ${s.focusAreas}`,
    `本次侧重流派(JSON): ${s.focusFrameworks}`,
    `本次侧重点: ${truncate(s.focusEmphasis || "", 1200)}`,
  ].join("\n");
}

function buildQuestionnaireBlock(q: PreCommQuestionnaire): string {
  return [
    `来意: ${q.motivation}`,
    `主话题: ${q.mainTopics}`,
    `卡点: ${q.stuckPoints}`,
    `期待: ${q.expectations}`,
    `担忧: ${q.concerns}`,
    `当前情境: ${q.context}`,
    `近期关键事件: ${q.recentEvents}`,
  ].join("\n");
}

function buildMaterialsBlock(entries: PreCommEntry[]): string {
  if (entries.length === 0) return "（尚无材料条目）";
  return entries
    .map((e, i) => {
      const body = truncate(e.content, 6000);
      return `### 材料 ${i + 1} [${e.type}] ${e.title}\n${body}`;
    })
    .join("\n\n");
}

function buildQuestionCatalog(): string {
  return QUESTIONS.map(
    (q) => `${q.id}\t${q.category}\t${q.question.replace(/\s+/g, " ").trim()}`,
  ).join("\n");
}

async function openaiChatText(params: {
  system: string;
  user: string;
  jsonObject?: boolean;
}): Promise<{ text: string; model: string }> {
  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    const err = new Error("MISSING_OPENAI_API_KEY");
    (err as Error & { code?: string }).code = "MISSING_OPENAI_API_KEY";
    throw err;
  }
  const base = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: params.system },
        { role: "user", content: params.user },
      ],
      temperature: 0.35,
      ...(params.jsonObject ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    const err = new Error(`OpenAI HTTP ${res.status}: ${t.slice(0, 800)}`);
    (err as Error & { code?: string }).code = "OPENAI_HTTP_ERROR";
    throw err;
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) {
    const err = new Error("EMPTY_MODEL_RESPONSE");
    (err as Error & { code?: string }).code = "EMPTY_MODEL_RESPONSE";
    throw err;
  }
  return { text, model };
}

const SYSTEM_BASE = `你是资深 ORSC（Organization & Relationship Systems Coaching）与共创式教练的督导助理，协助教练在访谈前消化预沟通材料。
输出语言：简体中文。保持专业、具体、可执行；区分事实与假设；涉及心理推断时标注为「假设」。
禁止编造材料中未出现的具体事实。`;

export async function runPrecommAi(params: {
  mode: "signals" | "domain" | "script" | "all";
  session: Session;
  materials: PreCommEntry[];
  questionnaire: PreCommQuestionnaire;
  coach: CoachProfile;
}): Promise<PreCommAiBundle> {
  const { mode, session, materials, questionnaire, coach } = params;
  const prev = parsePreCommAiBundle(session.preCommAiBundle);
  const prep = buildSessionPrep(session);
  const qBlock = buildQuestionnaireBlock(questionnaire);
  const mBlock = buildMaterialsBlock(materials);
  const coachBlock = buildCoachSummary(coach);
  const bundleBlock = [prep, "--- 教练档案 ---", coachBlock, "--- 问卷 ---", qBlock, "--- 材料 ---", mBlock].join(
    "\n\n",
  );

  if (mode === "signals") {
    const { text, model } = await openaiChatText({
      system: `${SYSTEM_BASE}\n任务：从材料中提炼教练进入访谈前应关注的「信号」——能量走向、边缘声音线索、敏感话题、可能的第三实体张力、需向受访者核实的点。使用 Markdown，分小标题组织。`,
      user: bundleBlock,
    });
    return {
      ...prev,
      signals: text.trim(),
      updatedAt: Date.now(),
      model,
    };
  }

  if (mode === "domain") {
    const { text, model } = await openaiChatText({
      system: `${SYSTEM_BASE}\n任务：做「领域调查」备忘——基于材料推断受访者的行业/角色语境、可能的专业术语、教练需补课或谦逊确认的知识盲区。说明无法联网，只能基于文本推断；列出需向受访者确认的问题。Markdown 输出。`,
      user: bundleBlock,
    });
    return {
      ...prev,
      domainBrief: text.trim(),
      updatedAt: Date.now(),
      model,
    };
  }

  if (mode === "script") {
    const catalog = buildQuestionCatalog();
    const { text, model } = await openaiChatText({
      system: `${SYSTEM_BASE}\n任务：从内置问题库中挑选 8–14 道最适合本次预沟通材料的题，按建议访谈顺序排列。\n只输出 JSON 对象，键为 scriptQuestionIds（字符串数组）与 scriptRationale（简短中文，说明选题逻辑）。scriptQuestionIds 必须全部来自给定目录中的 id。`,
      user: `${bundleBlock}\n\n--- 问题库（id \\t category \\t 题干）---\n${catalog}`,
      jsonObject: true,
    });
    let parsed: z.infer<typeof scriptJsonSchema>;
    try {
      parsed = scriptJsonSchema.parse(JSON.parse(text));
    } catch {
      throw Object.assign(new Error("SCRIPT_JSON_PARSE"), { code: "SCRIPT_JSON_PARSE" });
    }
    const scriptQuestionIds = sanitizeQuestionIds(parsed.scriptQuestionIds);
    return {
      ...prev,
      scriptQuestionIds,
      scriptRationale: (parsed.scriptRationale || "").trim(),
      updatedAt: Date.now(),
      model,
    };
  }

  // mode === "all"
  const catalog = buildQuestionCatalog();
  const { text, model } = await openaiChatText({
    system: `${SYSTEM_BASE}\n在一次回复中同时完成三件事，输出单个 JSON 对象，键如下：
- signals（string, Markdown）：同「信号提炼」要求
- domainBrief（string, Markdown）：同「领域调查」要求  
- scriptQuestionIds（string[]）：8–14 个 id，全部须来自问题库目录
- scriptRationale（string）：选题逻辑简述`,
    user: `${bundleBlock}\n\n--- 问题库（id \\t category \\t 题干）---\n${catalog}`,
    jsonObject: true,
  });
  let parsed: z.infer<typeof allJsonSchema>;
  try {
    parsed = allJsonSchema.parse(JSON.parse(text));
  } catch {
    throw Object.assign(new Error("ALL_JSON_PARSE"), { code: "ALL_JSON_PARSE" });
  }
  return {
    signals: parsed.signals.trim(),
    domainBrief: parsed.domainBrief.trim(),
    scriptQuestionIds: sanitizeQuestionIds(parsed.scriptQuestionIds),
    scriptRationale: (parsed.scriptRationale || "").trim(),
    updatedAt: Date.now(),
    model,
  };
}
