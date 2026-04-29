import { useRouter } from "expo-router"
import { Text, TouchableOpacity, View } from "react-native"

export default function SignUpSuccessScreen() {
  const router = useRouter()
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "700", marginBottom: 8 }}>登録ありがとうございます</Text>
      <Text style={{ color: "#6b7280", textAlign: "center", marginBottom: 16 }}>
        確認メールを送信しました。メールのリンクからアカウントを有効化してください。
      </Text>
      <TouchableOpacity onPress={() => router.push("/auth/login")}>
        <Text style={{ color: "#f43f5e" }}>ログインページへ</Text>
      </TouchableOpacity>
    </View>
  )
}
