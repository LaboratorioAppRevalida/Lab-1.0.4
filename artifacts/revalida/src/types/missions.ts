/**
 * missions.ts — Tipos centralizados para o sistema de missões dinâmicas.
 *
 * FASE 2: Condições JSONB com engine de regras genérico e expansível.
 * Compatível com o sistema legado (trigger_type/trigger_value).
 */

// ── Papéis suportados ─────────────────────────────────────────────────────────

export type SessionRole = "medico" | "paciente";

// ── Áreas médicas disponíveis ─────────────────────────────────────────────────

export const MISSION_AREAS = [
  "Clínica Médica",
  "Cirurgia",
  "Pediatria",
  "GO",
  "MFC",
] as const;

export type MissionArea = (typeof MISSION_AREAS)[number];

// ── Tipos de regra suportados ─────────────────────────────────────────────────

export type MissionRuleType = "station_completed";

// ── MissionRule — uma condição atômica ───────────────────────────────────────

/**
 * station_completed: estação concluída com filtros opcionais.
 *
 * Exemplos:
 *   { type: "station_completed", area: "Cirurgia", count: 10 }
 *   { type: "station_completed", role: "paciente", count: 5 }
 *   { type: "station_completed", multiplayer: true, count: 3 }
 *   { type: "station_completed", area: "Pediatria", count: 2 }
 */
export type StationCompletedRule = {
  type: "station_completed";
  area?: string;
  role?: SessionRole;
  multiplayer?: boolean;
  count: number;
};

/**
 * União discriminada — adicionar novos tipos aqui no futuro:
 * export type LoginRule = { type: "login"; count: number };
 * export type MissionRule = StationCompletedRule | LoginRule;
 */
export type MissionRule = StationCompletedRule;

/** Alias semântico para uma única regra (ex: entry em "rules") */
export type MissionCondition = MissionRule;

// ── MissionConditions — objeto armazenado no JSONB ───────────────────────────

/**
 * Formato oficial do campo `conditions` na tabela missions.
 * Missões sem este campo usam trigger_type/trigger_value (legado).
 */
export type MissionConditions = {
  rules: MissionRule[];
};

// ── Resultado de avaliação ────────────────────────────────────────────────────

export type RuleProgress = {
  rule: MissionRule;
  label: string;       // Descrição legível da regra
  current: number;
  target: number;
  done: boolean;
};

export type ConditionProgress = {
  rules: RuleProgress[];
  totalProgress: number;
  totalTarget: number;
  allDone: boolean;
  pct: number;
};
