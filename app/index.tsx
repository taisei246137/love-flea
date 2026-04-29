import { useRouter } from "expo-router"
import { useEffect } from "react"
import { ActivityIndicator, Text, View } from "react-native"
import { ensureProfileForCurrentUser } from "../lib/profile"
import { createClient } from "../lib/supabase"

export default function IndexGate() {
  const router = useRouter()

  useEffect(() => {
    const run = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        try { await ensureProfileForCurrentUser() } catch {}
        router.replace("/(tabs)")
      } else {
        router.replace("/auth/login")
      }
    }
    run()
  }, [router])

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
      <ActivityIndicator />
      <Text>起動中...</Text>
    </View>
  )
}
