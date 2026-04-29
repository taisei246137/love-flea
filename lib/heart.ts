import { createClient } from "./supabase"

export async function getHeartSelection(userId: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("heart_selections")
    .select("target_id")
    .eq("user_id", userId)
    .single()

  if (error && error.code !== "PGRST116") {
    throw error
  }

  return data?.target_id ?? null
}

export async function setHeartSelection(userId: string, targetId: string | null) {
  const supabase = createClient()

  if (!targetId) {
    const { error } = await supabase.from("heart_selections").delete().eq("user_id", userId)
    if (error) throw error
    return null
  }

  const { error } = await supabase
    .from("heart_selections")
    .upsert({ user_id: userId, target_id: targetId }, { onConflict: "user_id" })
  if (error) throw error

  return targetId
}
