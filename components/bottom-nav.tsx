import { usePathname, useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const items = [
    { label: "Home", path: "/home" as const },
    { label: "Search", path: "/search" as const },
    { label: "Profile", path: "/profile" as const },
  ];

  return (
    <View
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: insets.bottom + 12,
        padding: 12,
        borderRadius: 28,
        backgroundColor: "#fff7fb",
        borderWidth: 1,
        borderColor: "#fbcfe8",
        shadowColor: "#f472b6",
        shadowOpacity: 0.14,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        {items.map((item) => {
          const active = pathname === item.path;
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => router.push(item.path)}
              style={{
                flex: 1,
                minHeight: 52,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: active ? "#f43f5e" : "#fce7f3",
              }}
            >
              <Text style={{ color: active ? "#ffffff" : "#9d174d", fontWeight: "700", fontSize: 14 }}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
