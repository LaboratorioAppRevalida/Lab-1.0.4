/**
 * eventService.ts
 *
 * CRUD para as tabelas `events`, `event_rewards`, `event_missions`.
 * Fundação do sistema de eventos administráveis.
 *
 * Não implementado nesta versão:
 * - Battle pass / temporadas
 * - Cosméticos / loja
 */

import { supabase } from "./supabase";

export type EventType = "evento" | "especial" | "sazonal";
export type EventRewardType = "xp" | "title" | "badge";

export type DbEvent = {
  id:          string;
  name:        string;
  description: string;
  banner_url:  string | null;
  type:        EventType;
  is_active:   boolean;
  starts_at:   string | null;
  ends_at:     string | null;
  created_at:  string;
  updated_at:  string;
};

export type EventInput = Omit<DbEvent, "id" | "created_at" | "updated_at">;

export type DbEventReward = {
  id:           string;
  event_id:     string;
  reward_type:  EventRewardType;
  reward_value: string;
  title_id:     string | null;
  created_at:   string;
};

export type DbEventMission = {
  id:         string;
  event_id:   string;
  mission_id: string;
  created_at: string;
};

// ── Events CRUD ──────────────────────────────────────────────────────────────

export async function fetchEvents(): Promise<DbEvent[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createEvent(e: EventInput): Promise<DbEvent> {
  const { data, error } = await supabase
    .from("events")
    .insert(e)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateEvent(
  id: string,
  updates: Partial<EventInput>,
): Promise<void> {
  const { error } = await supabase.from("events").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) throw error;
}

export async function toggleEventActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from("events")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) throw error;
}

// ── Event Missions ────────────────────────────────────────────────────────────

export async function linkMissionToEvent(
  eventId: string,
  missionId: string,
): Promise<void> {
  const { error } = await supabase
    .from("event_missions")
    .insert({ event_id: eventId, mission_id: missionId });
  if (error && !error.code?.startsWith("23505")) throw error;
}

export async function unlinkMissionFromEvent(
  eventId: string,
  missionId: string,
): Promise<void> {
  const { error } = await supabase
    .from("event_missions")
    .delete()
    .eq("event_id", eventId)
    .eq("mission_id", missionId);
  if (error) throw error;
}
