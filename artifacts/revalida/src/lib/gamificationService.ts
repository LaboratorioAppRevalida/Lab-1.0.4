/**
 * gamificationService.ts
 *
 * Ponto centralizado para operações de XP e nível.
 * Toda lógica de concessão de XP deve passar por aqui.
 *
 * NÃO altera:
 * - O trigger DB `update_xp_nivel_on_session` (continua sendo a fonte
 *   autoritativa para XP de sessões).
 * - gamificationStorage.ts (continua funcionando para Conquistas.tsx).
 * - levelSystem.ts (continua sendo usado para cálculos no frontend).
 */

import { supabase } from "./supabase";
import { calculateLevel } from "./levelSystem";

export type XpGrantResult = {
  newXp: number;
  newLevel: number;
  leveledUp: boolean;
};

/**
 * Concede XP a um usuário e recalcula o nível.
 * Usado para missões, recompensas de eventos e concessões manuais do admin.
 *
 * NÃO usar para XP de sessões — isso é gerenciado pelo trigger DB.
 */
export async function grantXp(
  userId: string,
  amount: number,
): Promise<XpGrantResult | null> {
  if (amount <= 0) return null;

  const { data: profile, error: fetchErr } = await supabase
    .from("profiles")
    .select("xp_total, nivel")
    .eq("id", userId)
    .single();

  if (fetchErr || !profile) return null;

  const oldLevel = profile.nivel ?? 1;
  const newXp    = Math.max(0, (profile.xp_total ?? 0) + amount);
  const newLevel = calculateLevel(newXp);

  const { error } = await supabase
    .from("profiles")
    .update({
      xp_total:   newXp,
      nivel:      newLevel,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) return null;

  return { newXp, newLevel, leveledUp: newLevel > oldLevel };
}

/**
 * Retorna o status de gamificação de um usuário (XP, nível, streak).
 */
export async function fetchGamificationStatus(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("xp_total, nivel, streak_atual")
    .eq("id", userId)
    .single();

  if (error || !data) return null;

  return {
    xp:     data.xp_total    ?? 0,
    level:  data.nivel       ?? 1,
    streak: data.streak_atual ?? 0,
  };
}

/**
 * Define o XP total de um usuário diretamente (uso exclusivo admin).
 */
export async function adminSetXp(
  userId: string,
  xpTotal: number,
): Promise<boolean> {
  const newLevel = calculateLevel(xpTotal);
  const { error } = await supabase
    .from("profiles")
    .update({
      xp_total:   Math.max(0, xpTotal),
      nivel:      newLevel,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);
  return !error;
}
