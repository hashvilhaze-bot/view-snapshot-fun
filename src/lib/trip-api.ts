import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { TripFile, Answer } from "./trips";
export async function tripAdmin<T>(op: string, args: object = {}) {
  const { data, error } = await supabase.rpc("trip_admin", { op, args: args as Json });
  if (error) throw error;
  return data as T;
}
export async function getTripFile(ticket: string, reply: Answer | null = null) {
  if (!/^[0-9a-f]{64}$/.test(ticket)) throw new Error("bad link");
  const { data, error } = await supabase.rpc("trip_reply", { ticket, reply: reply as Json });
  if (error || !data) throw error;
  return data as TripFile;
}
