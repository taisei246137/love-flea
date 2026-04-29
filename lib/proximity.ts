import { createClient } from "./supabase"

export async function reportProximity(detectedUserId: string, rssi?: number) {
  const supabase = createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error("Unauthorized")

  if (!detectedUserId) throw new Error("Missing detectedUserId")

  const { data: heartSelection, error: heartError } = await supabase
    .from("heart_selections")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("target_id", detectedUserId)
    .single()
  if (heartError && heartError.code !== "PGRST116") throw heartError

  if (!heartSelection) {
    return { success: true, notified: false, reason: "no_heart_selection" as const }
  }

  const { error: insertError } = await supabase.from("proximity_events").insert({
    detector: user.id,
    detected: detectedUserId,
    rssi: rssi ?? null,
  })
  if (insertError) throw insertError

  return { success: true, notified: true }
}

export async function simulateProximityForCurrentUser() {
  const supabase = createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error("Unauthorized")

  const { data: hearts, error: heartsError } = await supabase
    .from("heart_selections")
    .select("user_id")
    .eq("target_id", user.id)
  if (heartsError) throw heartsError

  if (!hearts || hearts.length === 0) {
    return { success: true, message: "No heart selections to simulate proximity with", eventsCreated: 0 }
  }

  const nearbyCount = Math.min(Math.floor(Math.random() * 3) + 1, hearts.length)
  const shuffled = [...hearts].sort(() => 0.5 - Math.random())
  const nearbyFollowers = shuffled.slice(0, nearbyCount)

  const events = nearbyFollowers.map((f) => ({
    detector: f.user_id,
    detected: user.id,
    rssi: Math.floor(Math.random() * 30) - 70,
  }))

  const { error: insertError } = await supabase.from("proximity_events").insert(events)
  if (insertError) throw insertError

  return { success: true, message: `Simulated ${nearbyCount} nearby users`, eventsCreated: nearbyCount }
}
