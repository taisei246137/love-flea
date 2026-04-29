import { useRouter } from "expo-router"
import { useState } from "react"
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from "react-native"
import { createClient } from "../../lib/supabase"

export default function SignUpScreen() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [username, setUsername] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async () => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    if (password !== repeatPassword) {
      setError("パスワードが一致しません")
      setIsLoading(false)
      return
    }

    if (username.length < 3) {
      setError("ユーザー名は3文字以上必要です")
      setIsLoading(false)
      return
    }

    try {
      const normalized = username.toLowerCase().replace(/[^a-z0-9_]/g, "")
      // ユーザー名の重複チェック
      const { data: existing, error: existingError } = await supabase
        .from("profiles")
        .select("id", { count: "exact" })
        .eq("username", normalized)
        .limit(1)
      if (existingError) throw existingError
      if (existing && existing.length > 0) {
        throw new Error("このユーザー名は既に使用されています")
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${location.origin}/home`,
          data: {
            username: normalized,
            display_name: displayName || username,
          },
        },
      })
      if (error) throw error
      router.push("/auth/sign-up-success")
    } catch (e: any) {
      setError(e?.message ?? "エラーが発生しました")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
      <Text style={{ fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 16 }}>新規登録</Text>
      <View style={{ gap: 12 }}>
        <View>
          <Text style={{ marginBottom: 6 }}>ユーザー名</Text>
          <TextInput value={username} onChangeText={setUsername} placeholder="username" style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 }} />
          <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>英数字とアンダースコアのみ</Text>
        </View>
        <View>
          <Text style={{ marginBottom: 6 }}>表示名（オプション）</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} placeholder="山田太郎" style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 }} />
        </View>
        <View>
          <Text style={{ marginBottom: 6 }}>メールアドレス</Text>
          <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="m@example.com" style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 }} />
        </View>
        <View>
          <Text style={{ marginBottom: 6 }}>パスワード</Text>
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 }} />
        </View>
        <View>
          <Text style={{ marginBottom: 6 }}>パスワード（確認）</Text>
          <TextInput value={repeatPassword} onChangeText={setRepeatPassword} secureTextEntry placeholder="••••••••" style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 }} />
        </View>
        {error && <Text style={{ color: "#ef4444" }}>{error}</Text>}
        <TouchableOpacity onPress={handleSignUp} disabled={isLoading} style={{ backgroundColor: "#f43f5e", borderRadius: 8, padding: 12, alignItems: "center" }}>
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "600" }}>登録する</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/auth/login")}>
          <Text style={{ textAlign: "center", color: "#f43f5e", marginTop: 8 }}>ログイン</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
