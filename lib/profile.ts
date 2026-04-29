import { createClient } from "./supabase"

type UserMeta = {
  username?: string | null
  display_name?: string | null
  [key: string]: any
}

const sanitizeUsername = (name: string) => name.toLowerCase().replace(/[^a-z0-9_]/g, "")

export async function ensureProfileForCurrentUser() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  // 既に存在するなら何もしない
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle()
  if (selectError) throw selectError
  if (existing) return

  const meta = (user.user_metadata || {}) as UserMeta
  const baseUsername = meta.username ? sanitizeUsername(meta.username) : undefined
  const fallback = `user_${user.id.slice(0, 8)}`
  let username = baseUsername && baseUsername.length >= 3 ? baseUsername : fallback
  let displayName = meta.display_name || meta.username || username

  // そのまま挿入を試みる（RLS: auth.uid() = id を満たすため id は必須）
  const tryInsert = async (name: string) => {
    return await supabase
      .from("profiles")
      .insert({ id: user.id, username: name, display_name: displayName, avatar_url: null, bio: null })
  }

  const { error: insertError } = await tryInsert(username)
  if (!insertError) return

  // ユニーク制約衝突などの場合、サフィックスを付けて一度だけ再試行
  const alt = `${fallback}_${Math.random().toString(36).slice(2, 6)}`
  const { error: secondError } = await tryInsert(alt)
  if (secondError) throw secondError
}
