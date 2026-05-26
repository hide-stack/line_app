import { createClient } from "@supabase/supabase-js";
import { getEnv } from "./env";

const env = getEnv();

export const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

export async function upsertLineUser(lineUserId: string) {
  const { data, error } = await supabase
    .from("users")
    .upsert({ line_user_id: lineUserId }, { onConflict: "line_user_id" })
    .select("id, line_user_id")
    .single();

  if (error) {
    throw error;
  }

  return data;
}
