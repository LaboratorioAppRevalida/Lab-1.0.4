/**
 * missionRulesEngine.ts — FASE 2
 *
 * Engine genérica e expansível para avaliação de missões com conditions JSONB.
 *
 * Funções:
 *   matchRule()              — verifica se uma sessão satisfaz uma regra
 *   evaluateRule()           — avalia uma regra contra o histórico completo
 *   evaluateMissionProgress()— avalia todas as regras de uma missão
 *
 * Compatibilidade:
 *   Missões sem `conditions` → sistema legado (trigger_type/trigger_value)
 *   Missões com `conditions` → esta engine
 *
 * NÃO toca: XP, sessões, realtime, multiplayer, auth, rankings, storage.
 */

import type { SavedSession } from "@/contexts/TrainingContext";
import type {
  MissionRule,
  MissionConditions,
  RuleProgress,
  ConditionProgress,
} from "@/types/missions";
import { inferArea } from "@/lib/gamificationStorage";

// ── Helpers de rótulo legível ─────────────────────────────────────────────────

function ruleLabel(rule: MissionRule): string {
  if (rule.type === "station_completed") {
    const parts: string[] = [];
    if (rule.area) parts.push(rule.area);
    if (rule.role === "paciente") parts.push("como paciente");
    if (rule.role === "medico")   parts.push("como médico");
    if (rule.multiplayer)         parts.push("multiplayer");
    return parts.length > 0 ? parts.join(" · ") : "Estações";
  }
  return "Condição";
}

// ── matchRule ─────────────────────────────────────────────────────────────────

/**
 * Verifica se uma sessão satisfaz os filtros de uma regra.
 * Retorna true se a sessão conta para a regra.
 */
export function matchRule(session: SavedSession, rule: MissionRule): boolean {
  if (rule.type === "station_completed") {
    // Filtro por área
    if (rule.area !== undefined && rule.area !== "") {
      const sessionArea = inferArea(session.checklistTitle);
      if (sessionArea !== rule.area) return false;
    }
    // Filtro por papel (role)
    if (rule.role !== undefined) {
      if (session.role !== rule.role) return false;
    }
    // Filtro por multiplayer
    if (rule.multiplayer !== undefined) {
      const isMultiplayer =
        session.partnerName !== "Modo Solo" &&
        session.partnerName !== "" &&
        session.partnerName !== "__solo__";
      if (isMultiplayer !== rule.multiplayer) return false;
    }
    return true;
  }
  // Tipos futuros: retornar false por segurança até implementação
  return false;
}

// ── evaluateRule ──────────────────────────────────────────────────────────────

/**
 * Avalia uma única regra contra o histórico completo de sessões.
 * Retorna o progresso atual, target e se foi concluída.
 */
export function evaluateRule(
  rule: MissionRule,
  history: SavedSession[],
): RuleProgress {
  const matching = history.filter((s) => matchRule(s, rule)).length;
  const target  = rule.count;
  const current = Math.min(matching, target);

  return {
    rule,
    label:   ruleLabel(rule),
    current,
    target,
    done:    matching >= target,
  };
}

// ── evaluateMissionProgress ───────────────────────────────────────────────────

/**
 * Avalia todas as regras de uma missão contra o histórico completo.
 *
 * Recebe:
 *   conditions  — objeto MissionConditions da missão
 *   history     — histórico de sessões do usuário
 *
 * Retorna:
 *   ConditionProgress com progresso por regra, total e flag allDone
 *
 * A missão está completa apenas quando TODAS as regras estão satisfeitas.
 */
export function evaluateMissionProgress(
  conditions: MissionConditions,
  history: SavedSession[],
): ConditionProgress {
  const rules = conditions.rules.map((rule) => evaluateRule(rule, history));

  const allDone       = rules.length > 0 && rules.every((r) => r.done);
  const totalProgress = rules.reduce((sum, r) => sum + r.current, 0);
  const totalTarget   = rules.reduce((sum, r) => sum + r.target,  0);
  const pct = totalTarget > 0
    ? Math.min(100, Math.round((totalProgress / totalTarget) * 100))
    : 0;

  return { rules, totalProgress, totalTarget, allDone, pct };
}

// ── parseConditions ───────────────────────────────────────────────────────────

/**
 * Parse seguro do JSONB vindo do banco.
 * Retorna null se o valor for inválido ou vazio.
 */
export function parseConditions(raw: unknown): MissionConditions | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.rules) || obj.rules.length === 0) return null;
  return obj as MissionConditions;
}
