import { sessions, coachProfile } from '@shared/schema';
import type {
  Session, InsertSession, UpdateSession,
  CoachProfile, InsertCoachProfile, UpdateCoachProfile,
} from '@shared/schema';
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc } from "drizzle-orm";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

// ─── 初始化表（幂等） ───────────────────────────────
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    interviewee_name TEXT NOT NULL,
    interviewee_role TEXT DEFAULT '',
    system_context TEXT DEFAULT '',
    interviewee_background TEXT DEFAULT '',
    interviewee_domain_keywords TEXT DEFAULT '[]',
    intentions TEXT DEFAULT '',
    focus_areas TEXT DEFAULT '[]',
    focus_frameworks TEXT DEFAULT '[]',
    focus_emphasis TEXT DEFAULT '',
    pre_comm_materials TEXT DEFAULT '[]',
    pre_comm_questionnaire TEXT DEFAULT '{}',
    pre_comm_ai_bundle TEXT DEFAULT '{}',
    generated_script TEXT DEFAULT '[]',
    responses TEXT DEFAULT '[]',
    system_observations TEXT DEFAULT '',
    knowledge_venn TEXT DEFAULT '{}',
    journey_graph TEXT DEFAULT '{}',
    relationship_map TEXT DEFAULT '{}',
    insights TEXT DEFAULT '',
    interviewee_commitments TEXT DEFAULT '[]',
    coach_follow_ups TEXT DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'preparing',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS coach_profile (
    id INTEGER PRIMARY KEY,
    name TEXT DEFAULT '',
    schools TEXT DEFAULT '[]',
    expertise TEXT DEFAULT '[]',
    signature_frameworks TEXT DEFAULT '',
    questioning_style TEXT DEFAULT '',
    blind_spots TEXT DEFAULT '',
    domain_keywords TEXT DEFAULT '[]',
    bio TEXT DEFAULT '',
    updated_at INTEGER NOT NULL
  );
`);

// ─── 自动迁移：旧 sessions 表补字段 ─────────────────
function ensureColumn(table: string, column: string, def: string) {
  const cols = sqlite
    .prepare(`PRAGMA table_info(${table})`)
    .all() as Array<{ name: string }>;
  if (!cols.find((c) => c.name === column)) {
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  }
}
ensureColumn("sessions", "interviewee_domain_keywords", "TEXT DEFAULT '[]'");
ensureColumn("sessions", "focus_frameworks", "TEXT DEFAULT '[]'");
ensureColumn("sessions", "focus_emphasis", "TEXT DEFAULT ''");
ensureColumn("sessions", "pre_comm_materials", "TEXT DEFAULT '[]'");
ensureColumn("sessions", "pre_comm_questionnaire", "TEXT DEFAULT '{}'");
ensureColumn("sessions", "pre_comm_ai_bundle", "TEXT DEFAULT '{}'");
ensureColumn("sessions", "knowledge_venn", "TEXT DEFAULT '{}'");
ensureColumn("sessions", "journey_graph", "TEXT DEFAULT '{}'");
ensureColumn("sessions", "relationship_map", "TEXT DEFAULT '{}'");

export const db = drizzle(sqlite);

export interface IStorage {
  listSessions(): Session[];
  getSession(id: number): Session | undefined;
  createSession(data: InsertSession): Session;
  updateSession(id: number, data: UpdateSession): Session | undefined;
  deleteSession(id: number): boolean;
  getCoachProfile(): CoachProfile;
  upsertCoachProfile(data: UpdateCoachProfile): CoachProfile;
}

export class DatabaseStorage implements IStorage {
  listSessions(): Session[] {
    return db.select().from(sessions).orderBy(desc(sessions.updatedAt)).all();
  }

  getSession(id: number): Session | undefined {
    return db.select().from(sessions).where(eq(sessions.id, id)).get();
  }

  createSession(data: InsertSession): Session {
    const now = Date.now();
    return db
      .insert(sessions)
      .values({ ...data, createdAt: now, updatedAt: now })
      .returning()
      .get();
  }

  updateSession(id: number, data: UpdateSession): Session | undefined {
    const now = Date.now();
    return db
      .update(sessions)
      .set({ ...data, updatedAt: now })
      .where(eq(sessions.id, id))
      .returning()
      .get();
  }

  deleteSession(id: number): boolean {
    const result = db.delete(sessions).where(eq(sessions.id, id)).run();
    return result.changes > 0;
  }

  getCoachProfile(): CoachProfile {
    const existing = db
      .select()
      .from(coachProfile)
      .where(eq(coachProfile.id, 1))
      .get();
    if (existing) return existing;
    // 首次访问时创建默认空档案
    const now = Date.now();
    return db
      .insert(coachProfile)
      .values({ id: 1, updatedAt: now })
      .returning()
      .get();
  }

  upsertCoachProfile(data: UpdateCoachProfile): CoachProfile {
    const now = Date.now();
    const existing = db
      .select()
      .from(coachProfile)
      .where(eq(coachProfile.id, 1))
      .get();
    if (existing) {
      return db
        .update(coachProfile)
        .set({ ...data, updatedAt: now })
        .where(eq(coachProfile.id, 1))
        .returning()
        .get();
    }
    return db
      .insert(coachProfile)
      .values({ id: 1, ...data, updatedAt: now })
      .returning()
      .get();
  }
}

export const storage = new DatabaseStorage();
