import { PermissionsAndroid, Platform } from "react-native"
import { BleManager, State } from "react-native-ble-plx"

const DEVICE_NAME_PREFIX = "loveflea:"
let manager: BleManager | null = null

export function getBleManager() {
  if (!manager) manager = new BleManager()
  return manager
}

export async function requestBlePermissions() {
  if (Platform.OS !== "android") return true

  const permissions = [
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  ].filter(Boolean)

  const result = await PermissionsAndroid.requestMultiple(permissions as any)
  const resultMap = result as Record<string, string>
  return permissions.every((permission) => resultMap[permission] === PermissionsAndroid.RESULTS.GRANTED)
}

export async function ensureBlePoweredOn(timeoutMs = 8000) {
  const ble = getBleManager()
  const current = await ble.state()
  if (current === State.PoweredOn) return true

  return new Promise<boolean>((resolve) => {
    let subscription: { remove: () => void } | null = null
    const timeout = setTimeout(() => {
      subscription?.remove()
      resolve(false)
    }, timeoutMs)

    subscription = ble.onStateChange((state) => {
      if (state === State.PoweredOn) {
        clearTimeout(timeout)
        subscription?.remove()
        resolve(true)
      }
    }, true)
  })
}

export function parseUserIdFromDeviceName(deviceName?: string | null) {
  if (!deviceName) return null
  if (!deviceName.startsWith(DEVICE_NAME_PREFIX)) return null
  const userId = deviceName.slice(DEVICE_NAME_PREFIX.length).trim()
  return userId.length > 0 ? userId : null
}

export function startProximityScan(onDetect: (userId: string) => void) {
  const ble = getBleManager()
  const seen = new Set<string>()

  ble.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
    if (error || !device) return

    const userId =
      parseUserIdFromDeviceName(device.localName) ??
      parseUserIdFromDeviceName(device.name)

    if (!userId || seen.has(userId)) return
    seen.add(userId)
    onDetect(userId)
  })

  return () => ble.stopDeviceScan()
}

export function getBleDeviceNameForUser(userId: string) {
  return `${DEVICE_NAME_PREFIX}${userId}`
}
