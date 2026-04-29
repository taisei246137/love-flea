import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { FlatList, Text, TouchableOpacity, View } from "react-native"
import { BottomNav } from "../components/bottom-nav"
import { simulateProximityForCurrentUser } from "../lib/proximity"
import { createClient } from "../lib/supabase"

type ProximityEvent = {
  id: string
  detector: string
  detected: string
  rssi: number | null
  created_at: string
}

export default function HomeScreen() {
  const router = useRouter()
  const [nearbyCount, setNearbyCount] = useState(0)
  const [followersCount, setFollowersCount] = useState(0)
  const [events, setEvents] = useState<ProximityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()
      setLoading(true)
      setError(null)

      try {
        // 🔐 ログインユーザー取得
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) {
          router.push("/auth/login")
          return
        }

        // ❤️ フォロワー数
        const { count } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("followee", user.id)

        setFollowersCount(count ?? 0)

        // 📡 直近24時間の近接イベント
        const { data: proximityEvents } = await supabase
          .from("proximity_events")
          .select("*")
          .eq("detected", user.id)
          .gte(
            "created_at",
            new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
          )
          .order("created_at", { ascending: false })
          .limit(10)

        setEvents(proximityEvents ?? [])

        // 👥 直近1時間のユニーク検出人数
        const { data: recentDetectors } = await supabase
          .from("proximity_events")
          .select("detector")
          .eq("detected", user.id)
          .gte(
            "created_at",
            new Date(Date.now() - 60 * 60 * 1000).toISOString()
          )

        const uniqueDetectors = new Set(
          (recentDetectors ?? []).map((d) => d.detector)
        )

        setNearbyCount(uniqueDetectors.size)
      } catch (e: any) {
        setError(e?.message ?? "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  // 🧪 シミュレーション
  const onSimulate = async () => {
    try {
      await simulateProximityForCurrentUser()

      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data } = await supabase
        .from("proximity_events")
        .select("*")
        .eq("detected", user.id)
        .order("created_at", { ascending: false })
        .limit(10)

      setEvents(data ?? [])
    } catch {}
  }

  return (
    <View style={{ flex: 1, paddingTop: 24, paddingBottom: 140, backgroundColor: "#fff7fb" }}>
      <View style={{ position: "absolute", top: -50, right: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: "#fecdd3", opacity: 0.5 }} />
      <View style={{ position: "absolute", top: 120, left: -40, width: 120, height: 120, borderRadius: 60, backgroundColor: "#fce7f3", opacity: 0.9 }} />

      <View style={{ paddingHorizontal: 16, paddingVertical: 20, alignItems: "center" }}>
        <Text style={{ fontSize: 26, fontWeight: "800", textAlign: "center", color: "#9d174d" }}>
          NearHeart
        </Text>
        <Text style={{ textAlign: "center", color: "#be185d", marginTop: 6, fontSize: 14 }}>
          あなたを好きな人が近くにいます
        </Text>
      </View>

      <View style={{ alignItems: "center", paddingHorizontal: 16 }}>
        <View style={{ width: "100%", maxWidth: 480, backgroundColor: "#ffffff", borderRadius: 28, paddingVertical: 28, paddingHorizontal: 20, borderWidth: 1, borderColor: "#fbcfe8", shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3, alignItems: "center" }}>
          <Text style={{ fontSize: 52, fontWeight: "800", color: "#f43f5e" }}>
            {nearbyCount}
          </Text>
          <Text style={{ color: "#be185d", marginTop: 6, fontSize: 14, textAlign: "center" }}>
            近くにいる「好き」ユーザー数 / 合計 {followersCount}
          </Text>

          <TouchableOpacity
            onPress={onSimulate}
            style={{
              marginTop: 18,
              backgroundColor: "#f43f5e",
              minHeight: 56,
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: 18,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
              近接をシミュレート
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {events.length > 0 && (
        <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
          <Text style={{ color: "#be185d", marginBottom: 8, fontWeight: "700" }}>
            最近の検出
          </Text>

          <FlatList
            data={events.slice(0, 3)}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View
                style={{
                  backgroundColor: "#fff",
                  borderColor: "#fbcfe8",
                  borderWidth: 1,
                  borderRadius: 20,
                  padding: 16,
                  marginBottom: 10,
                  shadowColor: "#f472b6",
                  shadowOpacity: 0.06,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 2,
                }}
              >
                <Text style={{ color: "#111827", fontWeight: "700" }}>
                  あなたを好きな人が近くにいました
                </Text>
                <Text
                  style={{
                    color: "#be185d",
                    marginTop: 4,
                    fontSize: 12,
                  }}
                >
                  {new Date(item.created_at).toLocaleString("ja-JP", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            )}
          />
        </View>
      )}

      {error && (
        <Text style={{ color: "#dc2626", textAlign: "center", marginTop: 16 }}>
          {error}
        </Text>
      )}
      <BottomNav />
    </View>
  )
}
