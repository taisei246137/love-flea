import { useRouter } from "expo-router"
import { useState } from "react"
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from "react-native"
import { ensureProfileForCurrentUser } from "../../lib/profile"
import { createClient } from "../../lib/supabase"

export default function LoginScreen() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async () => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      try { await ensureProfileForCurrentUser() } catch {}
      router.push("/(tabs)")
    } catch (e: any) {
      setError(e?.message ?? "エラーが発生しました")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "center", backgroundColor: "#f8fafc" }}>
      <Text style={{ fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 16, color: "#0f172a" }}>ログイン</Text>
      <View style={{ gap: 12 }}>
        <View>
          <Text style={{ marginBottom: 6, color: "#0f172a" }}>メールアドレス</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="m@example.com"
            placeholderTextColor="#94a3b8"
            style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 8, padding: 10, backgroundColor: "#fff", color: "#0f172a" }}
          />
        </View>
        <View>
          <Text style={{ marginBottom: 6, color: "#0f172a" }}>パスワード</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor="#94a3b8"
            style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 8, padding: 10, backgroundColor: "#fff", color: "#0f172a" }}
          />
        </View>
        {error && <Text style={{ color: "#ef4444" }}>{error}</Text>}
        <TouchableOpacity onPress={handleLogin} disabled={isLoading} style={{ backgroundColor: "#f43f5e", borderRadius: 8, padding: 12, alignItems: "center" }}>
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "600" }}>ログイン</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/auth/sign-up")}>
          <Text style={{ textAlign: "center", color: "#f43f5e", marginTop: 8 }}>新規登録</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
