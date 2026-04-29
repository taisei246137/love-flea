import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { FlatList, Text, TextInput, TouchableOpacity, View } from "react-native"
import { BottomNav } from "../components/bottom-nav"
import { createClient } from "../lib/supabase"

type Profile = {
  id: string
  username: string
  display_name: string | null
}

export default function SearchScreen() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Profile[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set())
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push("/auth/login"); return }
      setCurrentUserId(user.id)
    }
    init()
  }, [router])

  const search = async () => {
    const supabase = createClient()
    setLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .ilike("username", `%${query}%`)
        .limit(20)
      if (error) throw error
      setResults(data || [])
    } catch (e: any) {
      setError(e?.message ?? "検索エラー")
    } finally {
      setLoading(false)
    }
  }

  const follow = async (targetId: string) => {
    if (!currentUserId) return
    const supabase = createClient()
    try {
      const { error } = await supabase
        .from("follow_requests")
        .insert({ requester: currentUserId, target: targetId, status: "pending" })
      if (error) throw error
      setRequestedIds((prev) => new Set(prev).add(targetId))
      setSuccessMessage("フォロー申請を送信しました")
      setTimeout(() => setSuccessMessage(null), 2500)
    } catch (e: any) {
      setError(e?.message ?? "申請エラー")
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff7fb", paddingTop: 24 }}>
      <View style={{ position: "absolute", top: -50, right: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: "#fecdd3", opacity: 0.45 }} />
      <View style={{ position: "absolute", top: 110, left: -40, width: 120, height: 120, borderRadius: 60, backgroundColor: "#fce7f3", opacity: 0.85 }} />

      <View style={{ paddingHorizontal: 16, paddingVertical: 24 }}>
        <Text style={{ fontSize: 26, fontWeight: "800", color: "#9d174d" }}>ユーザー検索</Text>
        <Text style={{ color: "#be185d", marginTop: 4 }}>ユーザー名で検索してフォローしよう</Text>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ユーザー名を入力"
          autoCapitalize="none"
          style={{ borderWidth: 1, borderColor: "#fbcfe8", backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 14, minHeight: 56, fontSize: 16 }}
        />
        <TouchableOpacity onPress={search} style={{ backgroundColor: "#f43f5e", minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>検索</Text>
        </TouchableOpacity>
        {error && <Text style={{ color: "#dc2626" }}>{error}</Text>}
        {successMessage && (
          <View style={{ backgroundColor: "#fdf2f8", borderColor: "#f9a8d4", borderWidth: 1, padding: 12, borderRadius: 18 }}>
            <Text style={{ color: "#9d174d", fontWeight: "700" }}>{successMessage}</Text>
          </View>
        )}
      </View>

      <View style={{ padding: 16, paddingBottom: 140 }}>
        {loading ? (
          <Text>検索中...</Text>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={<Text style={{ color: "#be185d" }}>該当ユーザーが見つかりませんでした</Text>}
            renderItem={({ item }) => (
              <View style={{ padding: 14, borderWidth: 1, borderColor: "#fbcfe8", backgroundColor: "#fff", borderRadius: 20, marginBottom: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View>
                  <Text style={{ fontWeight: "700", fontSize: 16 }}>{item.display_name ?? item.username}</Text>
                  <Text style={{ color: "#be185d" }}>@{item.username}</Text>
                </View>
                {requestedIds.has(item.id) ? (
                  <View style={{ backgroundColor: "#fce7f3", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 48, justifyContent: "center" }}>
                    <Text style={{ color: "#9d174d", fontWeight: "700" }}>申請済み</Text>
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => follow(item.id)} style={{ backgroundColor: "#f43f5e", minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontWeight: "700" }}>申請</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          />
        )}
      </View>
      <BottomNav />
    </View>
  )
}
