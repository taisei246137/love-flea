import { useEffect, useRef } from "react"
import { NativeEventEmitter, NativeModules, Platform } from "react-native"
import BLEAdvertiser from "react-native-ble-advertiser"
import { requestBlePermissions } from "../lib/ble"
import { getHeartSelection } from "../lib/heart"
import { reportProximity } from "../lib/proximity"
import { createClient } from "../lib/supabase"

const COMPANY_ID = 0x4c
const BROADCAST_PAYLOAD = [1]
const Advertiser = BLEAdvertiser as any

type DeviceFoundEvent = {
  serviceUuids?: string[] | null
  deviceName?: string | null
  deviceAddress?: string | null
  rssi?: number | null
}

function normalizeUuid(value: string) {
  return value.trim().toLowerCase()
}

async function canUseBluetooth() {
  try {
    const active = await BLEAdvertiser.isActive()
    return Boolean(active)
  } catch {
    return false
  }
}

export function BlePresenceBridge() {
  const scanSubscriptionRef = useRef<{ remove: () => void } | null>(null)
  const stopBroadcastRef = useRef<null | (() => Promise<void>)>(null)
  const stopScanRef = useRef<null | (() => Promise<void>)>(null)
  const currentUserIdRef = useRef<string | null>(null)
  const currentTargetIdRef = useRef<string | null>(null)
  const reportedTargetsRef = useRef<Set<string>>(new Set())
  const startingRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    const supabase = createClient()

    const eventEmitter = new NativeEventEmitter(NativeModules.BLEAdvertiser)

    const stopSession = async () => {
      scanSubscriptionRef.current?.remove()
      scanSubscriptionRef.current = null

      if (stopScanRef.current) {
        const stopScan = stopScanRef.current
        stopScanRef.current = null
        await stopScan().catch(() => {})
      }

      if (stopBroadcastRef.current) {
        const stopBroadcast = stopBroadcastRef.current
        stopBroadcastRef.current = null
        await stopBroadcast().catch(() => {})
      }

      currentUserIdRef.current = null
      currentTargetIdRef.current = null
      reportedTargetsRef.current.clear()
      startingRef.current = false
    }

    const startSession = async (userId: string) => {
      if (startingRef.current) return
      startingRef.current = true
      currentUserIdRef.current = userId

      try {
        if (Platform.OS === "android") {
          const granted = await requestBlePermissions()
          if (!granted) {
            return
          }
        }

        const bluetoothReady = await canUseBluetooth()
        if (!bluetoothReady) {
          return
        }

        Advertiser.setCompanyId(COMPANY_ID)

        await Advertiser.broadcast(userId, BROADCAST_PAYLOAD, {
          advertiseMode: Advertiser.ADVERTISE_MODE_BALANCED,
          txPowerLevel: Advertiser.ADVERTISE_TX_POWER_MEDIUM,
          connectable: false,
          includeDeviceName: false,
          includeTxPowerLevel: false,
        })

        stopBroadcastRef.current = async () => {
          await Advertiser.stopBroadcast().catch(() => {})
        }

        const listener = eventEmitter.addListener("onDeviceFound", async (event: DeviceFoundEvent) => {
          const myUserId = currentUserIdRef.current
          if (!myUserId) return

          const serviceUuids = (event.serviceUuids ?? [])
            .filter(Boolean)
            .map((uuid) => normalizeUuid(String(uuid)))

          if (serviceUuids.length === 0 || serviceUuids.includes(normalizeUuid(myUserId))) {
            return
          }

          const latestTargetId = await getHeartSelection(myUserId)

          if (latestTargetId !== currentTargetIdRef.current) {
            currentTargetIdRef.current = latestTargetId
            reportedTargetsRef.current.clear()
          }

          if (!latestTargetId) return

          const normalizedTargetId = normalizeUuid(latestTargetId)
          if (!serviceUuids.includes(normalizedTargetId)) return

          if (reportedTargetsRef.current.has(normalizedTargetId)) return
          reportedTargetsRef.current.add(normalizedTargetId)

          try {
            await reportProximity(latestTargetId)
          } catch {
            reportedTargetsRef.current.delete(normalizedTargetId)
          }
        })

        scanSubscriptionRef.current = listener

        await Advertiser.scan(null as unknown as number[], {
          scanMode: Advertiser.SCAN_MODE_LOW_LATENCY,
          reportDelay: 0,
        })

        stopScanRef.current = async () => {
          await Advertiser.stopScan().catch(() => {})
        }
      } finally {
        startingRef.current = false
      }
    }

    const syncPresence = async () => {
      if (cancelled) return

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (cancelled) return

      if (!user) {
        await stopSession()
        return
      }

      if (currentUserIdRef.current === user.id) {
        return
      }

      await stopSession()
      await startSession(user.id)
    }

    syncPresence().catch(() => {})

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return

      if (!session?.user) {
        stopSession().catch(() => {})
        return
      }

      if (currentUserIdRef.current === session.user.id) return

      stopSession()
        .then(() => startSession(session.user.id))
        .catch(() => {})
    })

    return () => {
      cancelled = true
      authListener.subscription.unsubscribe()
      stopSession().catch(() => {})
    }
  }, [])

  return null
}