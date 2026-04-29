import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { FlatList, SafeAreaView, Text, TouchableOpacity, View } from "react-native"
import { IconSymbol } from "../components/ui/icon-symbol"
import { getHeartSelection, setHeartSelection } from "../lib/heart"
import { createClient } from "../lib/supabase"

type Profile = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
}

export default function FollowersScreen() {
  const router = useRouter()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set())
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set())
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [selectedHeartId, setSelectedHeartId] = useState<string | null>(null)
  const [heartBusyId, setHeartBusyId] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      setLoading(true)
      setError(null)
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!user) {
          router.push("/auth/login")
          return
        }
        setCurrentUserId(user.id)

        const { data: followers, error: followersError } = await supabase
          .from("follows")
          .select("*, follower_profile:profiles!follows_follower_fkey(*)")
          .eq("followee", user.id)
          .order("created_at", { ascending: false })
        if (followersError) throw followersError

        const list = (followers || [])
          .map((follow: any) => follow.follower_profile)
          .filter(Boolean)
        setProfiles(list)

        const ids = new Set<string>((followers || []).map((follow: any) => follow.follower))
        setFollowingIds(ids)

        const heartId = await getHeartSelection(user.id)
        setSelectedHeartId(heartId)
      } catch (e: any) {
        setError(e?.message ?? "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  const toggleHeart = async (targetId: string) => {
    if (!currentUserId || heartBusyId) return
    setHeartBusyId(targetId)
    const nextId = selectedHeartId === targetId ? null : targetId
    try {
      const newId = await setHeartSelection(currentUserId, nextId)
      setSelectedHeartId(newId)
    } catch (e: any) {
      setError(e?.message ?? "ハートの更新に失敗しました")
    } finally {
      setHeartBusyId(null)
    }
  }

  const requestFollow = async (targetId: string) => {
    if (!currentUserId) return
    const supabase = createClient()
    try {
      const { error: requestError } = await supabase
        .from("follow_requests")
        .insert({ requester: currentUserId, target: targetId, status: "pending" })
      if (requestError) throw requestError
      setRequestedIds((prev) => new Set(prev).add(targetId))
      setSuccessMessage("フォロー申請を送信しました")
      setTimeout(() => setSuccessMessage(null), 2500)
    } catch (e: any) {
      setError(e?.message ?? "申請エラー")
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff7fb" }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14, minHeight: 48, justifyContent: "center" }}
        >
          <Text style={{ color: "#9d174d", fontWeight: "700" }}>{"< 戻る"}</Text>
        </TouchableOpacity>
        <View>
          <Text style={{ fontSize: 24, fontWeight: "800", color: "#9d174d" }}>フォロワー</Text>
          <Text style={{ color: "#be185d", marginTop: 2 }}>あなたをフォローしている人たち</Text>
        </View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 140 }}>
        {successMessage && (
          <View style={{ backgroundColor: "#fdf2f8", borderColor: "#f9a8d4", borderWidth: 1, padding: 12, borderRadius: 18, marginBottom: 12 }}>
            <Text style={{ color: "#9d174d", fontWeight: "700" }}>{successMessage}</Text>
          </View>
        )}
        {loading ? (
          <Text style={{ color: "#9d174d", paddingVertical: 16 }}>読み込み中...</Text>
        ) : profiles.length === 0 ? (
          <Text style={{ color: "#be185d", paddingVertical: 16 }}>フォロワーはまだいません</Text>
        ) : (
          <FlatList
            data={profiles}
            contentContainerStyle={{ paddingTop: 4, paddingBottom: 24 }}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => router.push(`/user/${item.id}`)}
                style={{ padding: 16, borderWidth: 1, borderColor: "#fbcfe8", backgroundColor: "#fff", borderRadius: 20, marginBottom: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 72 }}
              >
                <View>
                  <Text style={{ fontWeight: "700", fontSize: 16 }}>{item.display_name ?? item.username}</Text>
                  <Text style={{ color: "#be185d" }}>@{item.username}</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {followingIds.has(item.id) ? (
                    <View style={{ backgroundColor: "#fce7f3", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 48, justifyContent: "center" }}>
                      <Text style={{ color: "#9d174d", fontWeight: "700" }}>フォロー中</Text>
                    </View>
                  ) : requestedIds.has(item.id) ? (
                    <View style={{ backgroundColor: "#fce7f3", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 48, justifyContent: "center" }}>
                      <Text style={{ color: "#9d174d", fontWeight: "700" }}>申請済み</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => requestFollow(item.id)}
                      style={{ backgroundColor: "#f43f5e", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 48, justifyContent: "center" }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "700" }}>申請</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => toggleHeart(item.id)} disabled={heartBusyId === item.id} style={{ padding: 6 }}>
                    <IconSymbol
                      name={selectedHeartId === item.id ? "heart.fill" : "heart"}
                      size={20}
                      color={selectedHeartId === item.id ? "#ef4444" : "#9ca3af"}
                    />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )}
          />
        )}
        {error && <Text style={{ color: "#dc2626", marginTop: 8 }}>{error}</Text>}
      </View>
    </SafeAreaView>
  )
}
