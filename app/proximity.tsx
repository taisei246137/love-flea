import { useEffect, useRef, useState } from "react"
import { SafeAreaView, Text, TouchableOpacity, View } from "react-native"
import { ensureBlePoweredOn, requestBlePermissions, startProximityScan } from "../lib/ble"
import { reportProximity, simulateProximityForCurrentUser } from "../lib/proximity"

export default function ProximityScreen() {
  const [status, setStatus] = useState<string>("")
  const [isScanning, setIsScanning] = useState(false)
  const stopScanRef = useRef<null | (() => void)>(null)

  const handleReport = async () => {
    setStatus("Reporting proximity...")
    try {
      // TODO: replace with actual detected user id from nearby scan
      const detectedUserId = "REPLACE_WITH_USER_ID"
      const result = await reportProximity(detectedUserId)
      setStatus(JSON.stringify(result))
    } catch (e: any) {
      setStatus(e?.message ?? "Error")
    }
  }

  const handleSimulate = async () => {
    setStatus("Simulating proximity...")
    try {
      const result = await simulateProximityForCurrentUser()
      setStatus(JSON.stringify(result))
    } catch (e: any) {
      setStatus(e?.message ?? "Error")
    }
  }

  const stopScan = () => {
    stopScanRef.current?.()
    stopScanRef.current = null
    setIsScanning(false)
  }

  const handleStartScan = async () => {
    if (isScanning) return
    setStatus("Bluetooth準備中...")
    const granted = await requestBlePermissions()
    if (!granted) {
      setStatus("Bluetooth権限が必要です")
      return
    }

    const poweredOn = await ensureBlePoweredOn()
    if (!poweredOn) {
      setStatus("Bluetoothがオフです")
      return
    }

    setStatus("スキャン開始...")
    setIsScanning(true)
    stopScanRef.current = startProximityScan(async (detectedUserId) => {
      try {
        const result = await reportProximity(detectedUserId)
        const label = result.notified ? "通知" : "スキップ"
        setStatus(`検出: ${detectedUserId} / ${label}`)
      } catch (e: any) {
        setStatus(e?.message ?? "Error")
      }
    })
  }

  const handleStopScan = () => {
    stopScan()
    setStatus("スキャン停止")
  }

  useEffect(() => stopScan, [])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff7fb" }}>
      <View style={{ flex: 1, padding: 16, gap: 12 }}>
        <View style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 24, padding: 18, shadowColor: "#f472b6", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
          <Text style={{ fontSize: 24, fontWeight: "800", color: "#9d174d" }}>Proximity</Text>
          <Text style={{ color: "#be185d", marginTop: 6, lineHeight: 20 }}>
            近接検出はBLEスキャンで行います。端末の広告名は "loveflea:USER_ID" 形式を想定しています。
          </Text>
        </View>

        <View style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 24, padding: 18, gap: 10 }}>
          <TouchableOpacity
            onPress={handleStartScan}
            style={{ backgroundColor: "#f43f5e", minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>{isScanning ? "スキャン中" : "スキャン開始"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleStopScan}
            style={{ backgroundColor: "#fce7f3", minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#9d174d", fontWeight: "700", fontSize: 16 }}>スキャン停止</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleReport}
            style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#9d174d", fontWeight: "700", fontSize: 16 }}>Report Proximity</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSimulate}
            style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: "#fbcfe8", minHeight: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#9d174d", fontWeight: "700", fontSize: 16 }}>Simulate Proximity</Text>
          </TouchableOpacity>
        </View>

        {!!status && (
          <View style={{ backgroundColor: "#fff1f2", borderWidth: 1, borderColor: "#fbcfe8", borderRadius: 18, padding: 14 }}>
            <Text style={{ color: "#9d174d", fontWeight: "700" }}>{status}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}
