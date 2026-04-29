import { useLocalSearchParams, useRouter } from "expo-router"
import { Text, TouchableOpacity, View } from "react-native"

export default function AuthErrorScreen() {
  const { error } = useLocalSearchParams<{ error?: string }>()
  const router = useRouter()

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "700", marginBottom: 8 }}>エラーが発生しました</Text>
      <Text style={{ color: "#6b7280", textAlign: "center", marginBottom: 16 }}>
        {error ? `エラーコード: ${error}` : "不明なエラーが発生しました"}
      </Text>
      <TouchableOpacity onPress={() => router.push("/auth/login")}>
        <Text style={{ color: "#f43f5e" }}>ログインページへ戻る</Text>
      </TouchableOpacity>
    </View>
  )
}
