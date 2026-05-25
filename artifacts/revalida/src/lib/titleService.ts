/**
 * titleService.ts
 *
 * CRUD para as tabelas `titles` e `user_titles` (Supabase).
 * Substitui LEVEL_NAMES hardcoded de levelSystem.ts
 * como fonte de verdade para o painel administrativo.
 */

import { supabase } from "./supabase";

export type TitleRarity = "common" | "rare" | "epic" | "legendary" | "exclusive" | "event";

export type DbTitle = {
  id:           string;
  name:         string;
  description:  string;
  rarity:       TitleRarity;
  color:        string;
  icon:         string | null;
  unlock_level: number | null;
  event_id:     string | null;
  is_active:    boolean;
  created_at:   string;
  updated_at:   string;
};

export type TitleInput = Omit<DbTitle, "id" | "created_at" | "updated_at">;

export type DbUserTitle = {
  id:          string;
  user_id:     string;
  title_id:    string;
  is_equipped: boolean;
  unlocked_at: string;
};

export const TITLE_RARITIES: { value: TitleRarity; label: string; color: string }[] = [
  { value: "common",    label: "Comum",     color: "#94a3b8" },
  { value: "rare",      label: "Raro",      color: "#3b82f6" },
  { value: "epic",      label: "Épico",     color: "#8b5cf6" },
  { value: "legendary", label: "Lendário",  color: "#f59e0b" },
  { value: "exclusive", label: "Exclusivo", color: "#ec4899" },
  { value: "event",     label: "Evento",    color: "#10b981" },
];

// ── Titles CRUD ─────────────────────────────────────────────────────────────

export async function fetchTitles(): Promise<DbTitle[]> {
  const { data, error } = await supabase
    .from("titles")
    .select("*")
    .order("unlock_level", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function createTitle(t: TitleInput): Promise<DbTitle> {
  const { data, error } = await supabase
    .from("titles")
    .insert(t)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTitle(
  id: string,
  updates: Partial<TitleInput>,
): Promise<void> {
  const { error } = await supabase.from("titles").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteTitle(id: string): Promise<void> {
  const { error } = await supabase.from("titles").delete().eq("id", id);
  if (error) throw error;
}

// ── User Titles ──────────────────────────────────────────────────────────────

export async function grantTitleToUser(
  userId: string,
  titleId: string,
): Promise<void> {
  const { error } = await supabase
    .from("user_titles")
    .insert({ user_id: userId, title_id: titleId });
  // Ignora violação de unicidade (título já concedido)
  if (error && !error.code?.startsWith("23505")) throw error;
}

export async function getUserTitles(
  userId: string,
): Promise<(DbUserTitle & { title: DbTitle })[]> {
  const { data, error } = await supabase
    .from("user_titles")
    .select("*, title:titles(*)")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []) as (DbUserTitle & { title: DbTitle })[];
}

export async function equipTitle(userId: string, titleId: string): Promise<void> {
  // Desequipa todos, depois equipa o selecionado
  await supabase
    .from("user_titles")
    .update({ is_equipped: false })
    .eq("user_id", userId);
  const { error } = await supabase
    .from("user_titles")
    .update({ is_equipped: true })
    .eq("user_id", userId)
    .eq("title_id", titleId);
  if (error) throw error;
}

export async function revokeTitle(userId: string, titleId: string): Promise<void> {
  const { error } = await supabase
    .from("user_titles")
    .delete()
    .eq("user_id", userId)
    .eq("title_id", titleId);
  if (error) throw error;
}
