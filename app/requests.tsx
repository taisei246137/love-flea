import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { FlatList, Text, TouchableOpacity, View } from "react-native"
import { BottomNav } from "../components/bottom-nav"
import { createClient } from "../lib/supabase"

type RequestItem = {
  id: string
  requester: string
  target: string
  status: "pending" | "accepted" | "rejected"
  created_at: string
  requester_profile?: {
    id: string
    username: string
    display_name: string | null
  }
}

export default function RequestsScreen() {
  const router = useRouter()
  const [requests, setRequests] = useState<RequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    const supabase = createClient()
    setLoading(true)
    setError(null)
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!user) { router.push("/auth/login"); return }

      const { data, error } = await supabase
        .from("follow_requests")
        .select("*, requester_profile:profiles!follow_requests_requester_fkey(*)")
        .eq("target", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
      if (error) throw error
      setRequests(data || [])
    } catch (e: any) {
      setError(e?.message ?? "エラーが発生しました")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleAccept = async (req: RequestItem) => {
    const supabase = createClient()
    await supabase.from("follow_requests").update({ status: "accepted" }).eq("id", req.id)
    await supabase.from("follows").insert({ follower: req.requester, followee: req.target })
    await load()
  }

  const handleReject = async (req: RequestItem) => {
    const supabase = createClient()
    await supabase.from("follow_requests").update({ status: "rejected" }).eq("id", req.id)
    await load()
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", paddingTop: 24 }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderColor: "#e5e7eb", flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TouchableOpacity onPress={() => router.push("/profile")}>
          <Text style={{ color: "#6b7280" }}>{"< 戻る"}</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: "700" }}>フォローリクエスト</Text>
      </View>

      <View style={{ padding: 16, paddingBottom: 72 }}>
        {loading ? (
          <Text>読み込み中...</Text>
        ) : (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={<Text style={{ color: "#6b7280" }}>新しいリクエストはありません</Text>}
            renderItem={({ item }) => (
              <View style={{ padding: 12, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 8, marginBottom: 8 }}>
                <Text style={{ fontWeight: "600" }}>{item.requester_profile?.display_name ?? item.requester_profile?.username ?? item.requester}</Text>
                <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>{new Date(item.created_at).toLocaleString("ja-JP")}</Text>
                <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
                  <TouchableOpacity onPress={() => handleAccept(item)} style={{ backgroundColor: "#10b981", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}>
                    <Text style={{ color: "#fff" }}>承認</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleReject(item)} style={{ backgroundColor: "#ef4444", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}>
                    <Text style={{ color: "#fff" }}>拒否</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}
        {error && <Text style={{ color: "#ef4444", marginTop: 8 }}>{error}</Text>}
      </View>
      <BottomNav />
    </View>
  )
}
