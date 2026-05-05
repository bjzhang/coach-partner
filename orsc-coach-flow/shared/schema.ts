import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ──────────────────────────────────────────────────────────
// 教练个人档案（单例：id 永远 = 1）
// ──────────────────────────────────────────────────────────
export const coachProfile = sqliteTable("coach_profile", {
  id: integer("id").primaryKey(),
  name: text("name").default(""),
  schools: text("schools").default("[]"), // JSON: ['co-active', 'gestalt', 'psychoanalytic', ...]
  expertise: text("expertise").default("[]"), // JSON: 专长领域 ['职业发展', '亲密关系', ...]
  signatureFrameworks: text("signature_frameworks").default(""), // 惯用框架描述
  questioningStyle: text("questioning_style").default(""), // 提问风格自述
  blindSpots: text("blind_spots").default(""), // 自觉盲区
  domainKeywords: text("domain_keywords").default("[]"), // JSON: 教练自身知识地图关键词
  bio: text("bio").default(""), // 自我介绍
  updatedAt: integer("updated_at").notNull(),
});

export const insertCoachProfileSchema = createInsertSchema(coachProfile).omit({
  id: true,
  updatedAt: true,
});
export const updateCoachProfileSchema = insertCoachProfileSchema.partial();
export type InsertCoachProfile = z.infer<typeof insertCoachProfileSchema>;
export type UpdateCoachProfile = z.infer<typeof updateCoachProfileSchema>;
export type CoachProfile = typeof coachProfile.$inferSelect;

// ──────────────────────────────────────────────────────────
// 访谈会话
// ──────────────────────────────────────────────────────────
export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // 受访者基本信息
  intervieweeName: text("interviewee_name").notNull(),
  intervieweeRole: text("interviewee_role").default(""),
  systemContext: text("system_context").default(""),
  intervieweeBackground: text("interviewee_background").default(""),
  intervieweeDomainKeywords: text("interviewee_domain_keywords").default("[]"), // JSON
  // 访谈目标与议题
  intentions: text("intentions").default(""),
  focusAreas: text("focus_areas").default("[]"),
  focusFrameworks: text("focus_frameworks").default("[]"), // JSON: 本次侧重流派
  focusEmphasis: text("focus_emphasis").default(""), // 本次访谈侧重点
  // 预沟通中心（V2.0 新增）
  preCommMaterials: text("pre_comm_materials").default("[]"), // JSON: PreCommEntry[]
  preCommQuestionnaire: text("pre_comm_questionnaire").default("{}"), // JSON: 结构化问卷
  /** JSON: PreCommAiBundle — AI 预沟通提炼结果 */
  preCommAiBundle: text("pre_comm_ai_bundle").default("{}"),
  // 生成的访谈脚本
  generatedScript: text("generated_script").default("[]"),
  // 访谈记录
  responses: text("responses").default("[]"),
  // 系统层面观察
  systemObservations: text("system_observations").default(""),
  // 可视化数据（V2.0 新增）
  knowledgeVenn: text("knowledge_venn").default("{}"), // JSON: KnowledgeVenn
  journeyGraph: text("journey_graph").default("{}"), // JSON: JourneyGraph (DAG)
  relationshipMap: text("relationship_map").default("{}"), // JSON: RelationshipMap
  // 总结与行动
  insights: text("insights").default(""),
  intervieweeCommitments: text("interviewee_commitments").default("[]"),
  coachFollowUps: text("coach_follow_ups").default("[]"),
  // 元数据
  status: text("status").notNull().default("preparing"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const updateSessionSchema = insertSessionSchema.partial();

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type UpdateSession = z.infer<typeof updateSessionSchema>;
export type Session = typeof sessions.$inferSelect;

// ──────────────────────────────────────────────────────────
// 前端类型
// ──────────────────────────────────────────────────────────
export interface InterviewResponse {
  questionId: string;
  category: string;
  question: string;
  answer: string;
  observations: string;
  energy: "" | "low" | "neutral" | "rising" | "high" | "shift";
  signals: string[];
}

export interface ScriptItem {
  questionId: string;
  category: string;
  question: string;
  note: string;
  isCustom: boolean;
}

export interface Commitment {
  text: string;
  by: string;
}

// 预沟通材料条目
export type PreCommType = "text" | "chat" | "email" | "voice_note" | "questionnaire";

export interface PreCommEntry {
  id: string;
  type: PreCommType;
  title: string;
  content: string;
  createdAt: number;
}

export interface PreCommQuestionnaire {
  motivation: string;       // 来意
  mainTopics: string;       // 主话题
  stuckPoints: string;      // 卡点
  expectations: string;     // 期待
  concerns: string;         // 担忧
  context: string;          // 当前所处情境
  recentEvents: string;     // 最近发生的关键事件
}

/** 预沟通阶段 AI 输出（仅存于服务端 JSON 字段） */
export interface PreCommAiBundle {
  signals: string;
  domainBrief: string;
  scriptQuestionIds: string[];
  scriptRationale: string;
  updatedAt: number;
  model?: string;
}

// 知识背景 Venn
export interface KnowledgeVenn {
  coachKnowledge: string[];        // 教练侧领域关键词
  intervieweeKnowledge: string[];  // 受访者侧领域关键词
  sharedKnowledge: string[];       // 共识区
  coachOnlyNotes: string;          // 教练独有 → 受访者的盲区 / 知识势差
  intervieweeOnlyNotes: string;    // 受访者独有 → 教练的好奇 / 谦逊空间
  thirdEntityNotes: string;        // 双方碰撞中浮现的第三实体
  edgeVoices: string;              // 边缘声音备注
}

// 流程分叉 DAG
export interface JourneyNode {
  id: string;
  label: string;
  kind: "question" | "branch" | "checkpoint" | "anchor";
  note: string;
  position?: { x: number; y: number };
}

export interface JourneyEdge {
  id: string;
  source: string;
  target: string;
  condition: string; // 例如：「如果对方说 X」
}

export interface JourneyGraph {
  nodes: JourneyNode[];
  edges: JourneyEdge[];
}

// 关系系统地图
export type RelationshipNodeKind = "person" | "role" | "ghost_role" | "system";

export interface RelationshipNode {
  id: string;
  label: string;
  kind: RelationshipNodeKind;
  note: string;
}

export interface RelationshipEdge {
  id: string;
  source: string;
  target: string;
  tension: number;       // 1-5
  label: string;         // 关系性质："冲突"、"支撑"等
  energy: "low" | "neutral" | "rising" | "high" | "shift" | "";
}

export interface RelationshipMap {
  nodes: RelationshipNode[];
  edges: RelationshipEdge[];
}
