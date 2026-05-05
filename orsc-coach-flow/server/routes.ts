import type { Express, Request, Response } from "express";
import type { Server } from "node:http";
import { z } from "zod";
import { storage } from "./storage";
import {
  insertSessionSchema,
  updateSessionSchema,
  updateCoachProfileSchema,
} from "@shared/schema";
import {
  getOpenAiApiKey,
  runPrecommAi,
  resolveMaterialsForAi,
  resolveQuestionnaireForAi,
} from "./precommAi";
import type { ScriptItem } from "@shared/schema";
import { getQuestionById } from "@shared/questions";

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Sessions ────────────────────────────────────────
  app.get("/api/sessions", (_req: Request, res: Response) => {
    try {
      const list = storage.listSessions();
      res.json(list);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "failed to list sessions" });
    }
  });

  app.get("/api/sessions/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "invalid id" });
    const session = storage.getSession(id);
    if (!session) return res.status(404).json({ error: "not found" });
    res.json(session);
  });

  app.post("/api/sessions", (req: Request, res: Response) => {
    const parsed = insertSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    try {
      const created = storage.createSession(parsed.data);
      res.status(201).json(created);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "failed to create session" });
    }
  });

  app.patch("/api/sessions/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "invalid id" });
    const parsed = updateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    const updated = storage.updateSession(id, parsed.data);
    if (!updated) return res.status(404).json({ error: "not found" });
    res.json(updated);
  });

  app.delete("/api/sessions/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "invalid id" });
    const ok = storage.deleteSession(id);
    if (!ok) return res.status(404).json({ error: "not found" });
    res.status(204).end();
  });

  const precommAiRequestSchema = z.object({
    mode: z.enum(["signals", "domain", "script", "all"]),
    materials: z.any().optional(),
    questionnaire: z.any().optional(),
  });

  app.post("/api/sessions/:id/ai/precomm", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "invalid id" });
    const parsed = precommAiRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    if (!getOpenAiApiKey()) {
      return res.status(503).json({
        error: "missing_api_key",
        message:
          "未配置 OPENAI_API_KEY（或 ORSC_OPENAI_API_KEY）。请在运行环境中设置后重试；可选 OPENAI_BASE_URL、OPENAI_MODEL。",
      });
    }
    const session = storage.getSession(id);
    if (!session) return res.status(404).json({ error: "not found" });
    const materials = resolveMaterialsForAi(session, parsed.data.materials);
    const questionnaire = resolveQuestionnaireForAi(session, parsed.data.questionnaire);
    const coach = storage.getCoachProfile();
    try {
      const bundle = await runPrecommAi({
        mode: parsed.data.mode,
        session,
        materials,
        questionnaire,
        coach,
      });
      const updated = storage.updateSession(id, {
        preCommAiBundle: JSON.stringify(bundle),
      });
      if (!updated) return res.status(404).json({ error: "not found" });
      return res.json(updated);
    } catch (e) {
      const err = e as Error & { code?: string };
      console.error("precomm AI error:", e);
      if (err.code === "MISSING_OPENAI_API_KEY") {
        return res.status(503).json({
          error: "missing_api_key",
          message:
            "未配置 OPENAI_API_KEY（或 ORSC_OPENAI_API_KEY）。请在运行环境中设置后重试。",
        });
      }
      return res.status(500).json({
        error: "ai_failed",
        message: err.message || "AI 调用失败",
      });
    }
  });

  /** 将 AI 选题写入 generatedScript（仅追加库中题目，不覆盖已有条目）。 */
  app.post("/api/sessions/:id/ai/apply-script", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "invalid id" });
    const session = storage.getSession(id);
    if (!session) return res.status(404).json({ error: "not found" });
    const bundleRaw = session.preCommAiBundle;
    const bundle = safeParseJson<{
      scriptQuestionIds?: string[];
    }>(bundleRaw, {});
    const ids = Array.isArray(bundle.scriptQuestionIds) ? bundle.scriptQuestionIds : [];
    const existing = safeParseJson<ScriptItem[]>(session.generatedScript, []);
    const used = new Set(existing.map((s) => s.questionId));
    const additions: ScriptItem[] = [];
    for (const qid of ids) {
      if (used.has(qid)) continue;
      const q = getQuestionById(qid);
      if (!q) continue;
      used.add(qid);
      additions.push({
        questionId: q.id,
        category: q.category,
        question: q.question,
        note:
          q.intent + (q.followUps?.length ? "\n深化：" + q.followUps.join(" / ") : ""),
        isCustom: false,
      });
    }
    const merged = [...existing, ...additions];
    const nextStatus =
      session.status === "preparing" || session.status === "scripting" ? "scripting" : session.status;
    const updated = storage.updateSession(id, {
      generatedScript: JSON.stringify(merged),
      status: nextStatus,
    });
    if (!updated) return res.status(404).json({ error: "not found" });
    return res.json({ session: updated, addedCount: additions.length });
  });

  // Coach profile ───────────────────────────────────
  app.get("/api/coach-profile", (_req: Request, res: Response) => {
    try {
      res.json(storage.getCoachProfile());
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "failed to load profile" });
    }
  });

  app.put("/api/coach-profile", (req: Request, res: Response) => {
    const parsed = updateCoachProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    try {
      const updated = storage.upsertCoachProfile(parsed.data);
      res.json(updated);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "failed to update profile" });
    }
  });

  return httpServer;
}
