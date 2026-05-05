import type { Express, Request, Response } from "express";
import type { Server } from "node:http";
import { storage } from "./storage";
import {
  insertSessionSchema,
  updateSessionSchema,
  updateCoachProfileSchema,
} from "@shared/schema";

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
