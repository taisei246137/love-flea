import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native"
import { createClient } from "../lib/supabase"

type Profile = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
}

export default function SettingsScreen() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingBio, setEditingBio] = useState(false)
  const [editingDisplayName, setEditingDisplayName] = useState(false)
  const [newBio, setNewBio] = useState("")
  const [newDisplayName, setNewDisplayName] = useState("")

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      setLoading(true)
      setError(null)
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!user) { router.push("/auth/login"); return }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single()
        if (profileError) throw profileError
        setProfile(profile)
        setNewBio(profile.bio || "")
        setNewDisplayName(profile.display_name || "")
      } catch (e: any) {
        setError(e?.message ?? "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  const handleUpdateBio = async () => {
    if (!profile) return
    try {
      const supabase = createClient()
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ bio: newBio.trim() || null })
        .eq("id", profile.id)
      
      if (updateError) throw updateError
      setProfile({ ...profile, bio: newBio.trim() || null })
      setEditingBio(false)
    } catch (e: any) {
      setError(e?.message ?? "プロフィールの更新に失敗しました")
    }
  }

  const handleUpdateDisplayName = async () => {
    if (!profile) return
    try {
      const supabase = createClient()
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ display_name: newDisplayName.trim() || null })
        .eq("id", profile.id)
      
      if (updateError) throw updateError
      setProfile({ ...profile, display_name: newDisplayName.trim() || null })
      setEditingDisplayName(false)
    } catch (e: any) {
      setError(e?.message ?? "プロフィールの更新に失敗しました")
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff7fb" }}>
      <View
        style={{
          position: "absolute",
          top: -60,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: "#fecdd3",
          opacity: 0.55,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: 90,
          left: -60,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: "#fce7f3",
          opacity: 0.9,
        }}
      />

      <View style={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: "#fbcfe8" }}
        >
          <Text style={{ fontSize: 18, color: "#f43f5e", fontWeight: "700" }}>← 戻る</Text>
        </TouchableOpacity>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 22, fontWeight: "800", color: "#9d174d" }}>設定</Text>
          <Text style={{ fontSize: 12, color: "#be185d", marginTop: 2 }}>プロフィールをやさしく整える</Text>
        </View>
        <View style={{ width: 88 }} />
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#9f1239", fontSize: 16 }}>読み込み中...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36, gap: 18 }}>
          <View style={{ marginBottom: 6 }}>
            <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 18, borderWidth: 1, borderColor: "#fbcfe8", shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 10, color: "#9d174d" }}>プロフィール設定</Text>
            
              <TouchableOpacity
                onPress={() => setEditingDisplayName(true)}
                style={{ backgroundColor: "#fff1f2", borderRadius: 18, padding: 16, marginBottom: 12, minHeight: 64, justifyContent: "center" }}
              >
                <Text style={{ color: "#9f1239", fontSize: 13, marginBottom: 4, fontWeight: "700" }}>表示名</Text>
                <Text style={{ fontSize: 17, fontWeight: "700", color: "#111827" }}>{profile?.display_name || "未設定"}</Text>
              </TouchableOpacity>

              <View style={{ backgroundColor: "#fdf2f8", borderRadius: 18, padding: 16, marginBottom: 12, minHeight: 64, justifyContent: "center" }}>
                <Text style={{ color: "#9f1239", fontSize: 13, marginBottom: 4, fontWeight: "700" }}>ユーザー名</Text>
                <Text style={{ fontSize: 17, fontWeight: "700", color: "#111827" }}>@{profile?.username}</Text>
                <Text style={{ color: "#be185d", fontSize: 12, marginTop: 4 }}>プロフィール画面から変更できます</Text>
              </View>

              <TouchableOpacity
                onPress={() => setEditingBio(true)}
                style={{ backgroundColor: "#fff1f2", borderRadius: 18, padding: 16, minHeight: 64, justifyContent: "center" }}
              >
                <Text style={{ color: "#9f1239", fontSize: 13, marginBottom: 4, fontWeight: "700" }}>自己紹介</Text>
                <Text style={{ fontSize: 17, fontWeight: "700", color: "#111827" }}>{profile?.bio || "未設定"}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ backgroundColor: "#ffffff", borderRadius: 24, padding: 18, borderWidth: 1, borderColor: "#fbcfe8", shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 12, color: "#9d174d" }}>その他</Text>
            
            <TouchableOpacity style={{ backgroundColor: "#fdf2f8", borderRadius: 18, padding: 16, marginBottom: 12, minHeight: 56, justifyContent: "center" }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>ブロック一覧</Text>
            </TouchableOpacity>

            <TouchableOpacity style={{ backgroundColor: "#fdf2f8", borderRadius: 18, padding: 16, marginBottom: 12, minHeight: 56, justifyContent: "center" }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>プライバシー設定</Text>
            </TouchableOpacity>

            <TouchableOpacity style={{ backgroundColor: "#fdf2f8", borderRadius: 18, padding: 16, minHeight: 56, justifyContent: "center" }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>利用規約</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {error && (
        <View style={{ padding: 16, backgroundColor: "#fee2e2" }}>
          <Text style={{ color: "#ef4444" }}>{error}</Text>
        </View>
      )}

      {/* 表示名編集モーダル */}
      <Modal
        visible={editingDisplayName}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditingDisplayName(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 12, padding: 24, width: "85%", maxWidth: 400 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 16, color: "#9d174d" }}>表示名を編集</Text>
            <TextInput
              value={newDisplayName}
              onChangeText={setNewDisplayName}
              placeholder="表示名を入力"
              style={{ borderWidth: 1, borderColor: "#fbcfe8", backgroundColor: "#fff7fb", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 16, fontSize: 16, minHeight: 56 }}
              placeholderTextColor="#9ca3af"
            />
            <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
              <TouchableOpacity
                onPress={() => setEditingDisplayName(false)}
                style={{ backgroundColor: "#fce7f3", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, minHeight: 56, justifyContent: "center" }}
              >
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUpdateDisplayName}
                style={{ backgroundColor: "#f43f5e", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, minHeight: 56, justifyContent: "center" }}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 自己紹介編集モーダル */}
      <Modal
        visible={editingBio}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditingBio(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 12, padding: 24, width: "85%", maxWidth: 400 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 16, color: "#9d174d" }}>自己紹介を編集</Text>
            <TextInput
              value={newBio}
              onChangeText={setNewBio}
              placeholder="自己紹介を入力"
              multiline={true}
              numberOfLines={4}
              style={{ borderWidth: 1, borderColor: "#fbcfe8", backgroundColor: "#fff7fb", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 16, fontSize: 16, textAlignVertical: "top", minHeight: 120 }}
              placeholderTextColor="#9ca3af"
            />
            <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
              <TouchableOpacity
                onPress={() => setEditingBio(false)}
                style={{ backgroundColor: "#fce7f3", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, minHeight: 56, justifyContent: "center" }}
              >
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUpdateBio}
                style={{ backgroundColor: "#f43f5e", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, minHeight: 56, justifyContent: "center" }}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}
