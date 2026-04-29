import * as ImagePicker from "expo-image-picker"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Image, Modal, Text, TextInput, TouchableOpacity, View } from "react-native"
import { BottomNav } from "../components/bottom-nav"
import { createClient } from "../lib/supabase"

type Profile = {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
}

function base64ToUint8Array(base64: string) {
  const binaryString = globalThis.atob(base64)
  const bytes = new Uint8Array(binaryString.length)

  for (let index = 0; index < binaryString.length; index += 1) {
    bytes[index] = binaryString.charCodeAt(index)
  }

  return bytes
}

export default function ProfileScreen() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [uploading, setUploading] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [requestsCount, setRequestsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingUsername, setEditingUsername] = useState(false)
  const [newUsername, setNewUsername] = useState("")
  const [showAvatarPreview, setShowAvatarPreview] = useState(false)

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
        setNewUsername(profile.username)

        const { count: followersCount } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("followee", user.id)
        setFollowersCount(followersCount || 0)

        const { count: followingCount } = await supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower", user.id)
        setFollowingCount(followingCount || 0)

        const { count: requestsCount } = await supabase
          .from("follow_requests")
          .select("*", { count: "exact", head: true })
          .eq("target", user.id)
          .eq("status", "pending")
        setRequestsCount(requestsCount || 0)
      } catch (e: any) {
        setError(e?.message ?? "エラーが発生しました")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace("/auth/login")
  }

  const handleUpdateUsername = async () => {
    if (!newUsername.trim() || !profile) {
      setError("ユーザー名を入力してください")
      return
    }

    try {
      const supabase = createClient()
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ username: newUsername.trim() })
        .eq("id", profile.id)
      
      if (updateError) throw updateError
      
      setProfile({ ...profile, username: newUsername.trim() })
      setEditingUsername(false)
    } catch (e: any) {
      setError(e?.message ?? "ユーザー名の更新に失敗しました")
    }
  }

  const pickAndUploadAvatar = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== "granted") {
        setError("写真ライブラリへのアクセスが許可されていません")
        return
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      })
      if (result.canceled) return
      const asset = result.assets[0]
      if (!asset?.base64 || !profile?.id) return

      setUploading(true)
      const supabase = createClient()
      const fileName = `${profile.id}.jpg`
      const imageBytes = base64ToUint8Array(asset.base64)
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, imageBytes, { upsert: true, contentType: asset.mimeType ?? "image/jpeg" })
      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName)
      const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", profile.id)
      if (updateError) throw updateError

      setProfile({ ...profile, avatar_url: publicUrl })
    } catch (e: any) {
      setError(e?.message ?? "画像のアップロードに失敗しました")
    } finally {
      setUploading(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff7fb", paddingTop: 24, paddingBottom: 140 }}>
      <View style={{ position: "absolute", top: -50, right: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: "#fecdd3", opacity: 0.45 }} />
      <View style={{ position: "absolute", top: 110, left: -40, width: 120, height: 120, borderRadius: 60, backgroundColor: "#fce7f3", opacity: 0.85 }} />

      <View style={{ paddingHorizontal: 16, paddingVertical: 24, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ fontSize: 26, fontWeight: "800", color: "#9d174d" }}>プロフィール</Text>
          <Text style={{ color: "#be185d", marginTop: 4 }}>あなたらしさをふんわり整える</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity onPress={() => router.push("/settings")} style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 56, justifyContent: "center" }}>
            <Text style={{ color: "#9d174d", fontWeight: "700" }}>⚙️ 設定</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={{ backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fbcfe8", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, minHeight: 56, justifyContent: "center" }}>
            <Text style={{ color: "#9d174d", fontWeight: "700" }}>ログアウト</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#9d174d" }}>読み込み中...</Text>
        </View>
      ) : (
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ alignItems: "center", marginBottom: 8, backgroundColor: "#ffffff", borderRadius: 28, padding: 20, borderWidth: 1, borderColor: "#fbcfe8", shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
            {profile?.avatar_url ? (
              <TouchableOpacity onPress={() => setShowAvatarPreview(true)}>
                <Image source={{ uri: profile.avatar_url }} style={{ width: 96, height: 96, borderRadius: 48 }} />
              </TouchableOpacity>
            ) : (
              <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: "#fce7f3", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#9d174d", fontWeight: "700" }}>No Photo</Text>
              </View>
            )}
            <TouchableOpacity onPress={pickAndUploadAvatar} disabled={uploading} style={{ marginTop: 12, backgroundColor: "#f43f5e", minHeight: 56, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 18, justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>{uploading ? "アップロード中..." : "写真を変更"}</Text>
            </TouchableOpacity>
          </View>

          <Text style={{ fontSize: 22, fontWeight: "800", color: "#111827" }}>{profile?.display_name ?? profile?.username}</Text>
          {profile?.username && (
            <TouchableOpacity onPress={() => setEditingUsername(true)}>
              <Text style={{ color: "#be185d", fontWeight: "700" }}>@{profile.username}</Text>
            </TouchableOpacity>
          )}
          {profile?.bio && <Text style={{ color: "#6b7280", marginTop: 4 }}>{profile.bio}</Text>}

          <View style={{ flexDirection: "row", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
            <TouchableOpacity onPress={() => router.push("/followers")} style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, minHeight: 56, justifyContent: "center" }}> 
              <Text style={{ fontWeight: "700" }}>フォロワー {followersCount}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push("/following")} style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, minHeight: 56, justifyContent: "center" }}> 
              <Text style={{ fontWeight: "700" }}>フォロー中 {followingCount}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push("/requests")} style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, minHeight: 56, justifyContent: "center" }}> 
              <Text style={{ fontWeight: "700" }}>申請 {requestsCount}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {error && (
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#dc2626" }}>{error}</Text>
        </View>
      )}

      <Modal
        visible={editingUsername}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditingUsername(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 12, padding: 24, width: "85%", maxWidth: 400 }}>
            <Text style={{ fontSize: 18, fontWeight: "700", marginBottom: 16 }}>ユーザー名を編集</Text>
            <TextInput
              value={newUsername}
              onChangeText={setNewUsername}
              placeholder="ユーザー名"
              style={{ borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 16, fontSize: 16 }}
              placeholderTextColor="#9ca3af"
            />
            <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
              <TouchableOpacity
                onPress={() => setEditingUsername(false)}
                style={{ backgroundColor: "#e5e7eb", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 }}
              >
                <Text style={{ color: "#111827", fontWeight: "600" }}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUpdateUsername}
                style={{ backgroundColor: "#f43f5e", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 }}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* Avatar preview modal */}
      <Modal
        visible={showAvatarPreview}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowAvatarPreview(false)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.9)", justifyContent: "center", alignItems: "center" }}
        >
          {profile?.avatar_url && (
            <Image
              source={{ uri: profile.avatar_url }}
              style={{ width: "90%", height: "70%", borderRadius: 12 }}
              resizeMode="contain"
            />
          )}
          <View style={{ position: "absolute", top: 40, right: 20 }}>
            <Text style={{ color: "#fff", fontSize: 24 }}>✕</Text>
          </View>
        </TouchableOpacity>
      </Modal>
      <BottomNav />
    </View>
  )
}
