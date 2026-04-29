import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native"
import { createClient } from "../../lib/supabase"

type Profile = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
}

export default function UserDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [isRequested, setIsRequested] = useState(false)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      setLoading(true)
      setError(null)
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!user) { router.push("/auth/login"); return }
        setCurrentUserId(user.id)

        // 対象ユーザーのプロフィール
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", id)
          .single()
        if (profileError) throw profileError
        setProfile(profile)

        // フォロー状態
        const { count: followsCount, error: followsError } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower", user.id)
          .eq("followee", id)
        if (followsError) throw followsError
        setIsFollowing((followsCount || 0) > 0)

        // 申請状態
        const { count: reqCount, error: reqError } = await supabase
          .from("follow_requests")
          .select("*", { count: "exact", head: true })
          .eq("requester", user.id)
          .eq("target", id)
          .eq("status", "pending")
        if (reqError) throw reqError
        setIsRequested((reqCount || 0) > 0)
      } catch (e: any) {
        setError(e?.message ?? "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }
    if (id) load()
  }, [id, router])

  const requestFollow = async () => {
    if (!currentUserId || !id) return
    const supabase = createClient()
    try {
      const { error } = await supabase
        .from("follow_requests")
        .insert({ requester: currentUserId, target: id, status: "pending" })
      if (error) throw error
      setIsRequested(true)
    } catch (e: any) {
      setError(e?.message ?? "申請エラー")
    }
  }

  const unfollow = async () => {
    if (!currentUserId || !id) return
    const supabase = createClient()
    try {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower", currentUserId)
        .eq("followee", id)
      if (error) throw error
      setIsFollowing(false)
    } catch (e: any) {
      setError(e?.message ?? "解除エラー")
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff7fb" }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14, minHeight: 48, justifyContent: "center" }}>
          <Text style={{ color: "#9d174d", fontWeight: "700" }}>{"< 戻る"}</Text>
        </TouchableOpacity>
        <View>
          <Text style={{ fontSize: 24, fontWeight: "800", color: "#9d174d" }}>プロフィール詳細</Text>
          <Text style={{ color: "#be185d", marginTop: 2 }}>相手のプロフィールを確認</Text>
        </View>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#9d174d" }}>読み込み中...</Text>
        </View>
      ) : error ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#dc2626" }}>{error}</Text>
        </View>
      ) : !profile ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#be185d" }}>ユーザーが見つかりませんでした</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140, gap: 12 }}>
          <View style={{ alignItems: "center", marginBottom: 8, backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 28, padding: 20, shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={{ width: 96, height: 96, borderRadius: 48 }} />
            ) : (
              <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: "#fce7f3", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>No Photo</Text>
              </View>
            )}
          </View>

          <View style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 24, padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 22, fontWeight: "800", color: "#111827" }}>{profile.display_name ?? profile.username}</Text>
            <Text style={{ color: "#be185d", fontWeight: "700" }}>@{profile.username}</Text>
            {profile.bio && <Text style={{ color: "#6b7280", lineHeight: 22 }}>{profile.bio}</Text>}
          </View>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            {isFollowing ? (
              <TouchableOpacity onPress={unfollow} style={{ backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fbcfe8", minHeight: 56, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, justifyContent: "center" }}>
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>フォロー中（解除）</Text>
              </TouchableOpacity>
            ) : isRequested ? (
              <View style={{ backgroundColor: "#fce7f3", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, minHeight: 56, justifyContent: "center" }}>
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>申請済み</Text>
              </View>
            ) : (
              <TouchableOpacity onPress={requestFollow} style={{ backgroundColor: "#f43f5e", minHeight: 56, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>フォロー申請</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
