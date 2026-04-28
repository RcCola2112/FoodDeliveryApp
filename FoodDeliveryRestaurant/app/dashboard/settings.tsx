import Card from '@/components/ui/Card'
import { Colors } from '@/constants/theme'
import Header from '@/components/ui/Header'
import { AuthContext } from '@/context/AuthContext'
import { ToastContext } from '@/context/ToastContext'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import {
  changePassword,
  getSettings,
  updateDeliverySettings,
  updateOperatingHours,
  updateRestaurantProfile,
} from '@/services/adminService'
import { reverseGeocodeWithNominatim } from '@/services/geocoding'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'

const items = ['Restaurant Profile', 'Operating Hours', 'Delivery Settings', 'Change Password', 'Logout']
const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

async function getCurrentPositionAsync(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not available on this device.'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      },
      (error) => {
        reject(new Error(error.message || 'Unable to get current location.'))
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
      }
    )
  })
}

export default function Settings() {
  const { signOut } = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [activeSection, setActiveSection] = useState<string>('Restaurant Profile')
  const [saving, setSaving] = useState(false)
  const [locatingAddress, setLocatingAddress] = useState(false)
  const [resolvingAddress, setResolvingAddress] = useState(false)

  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    phone: '',
    cuisine_type: '',
    logo_url: '',
    cover_image_url: '',
    address_line1: '',
    address_city: '',
    address_state: '',
    address_postal_code: '',
    address_country: 'Philippines',
    address_latitude: '',
    address_longitude: '',
  })
  const [logoAsset, setLogoAsset] = useState<any | null>(null)
  const [coverAsset, setCoverAsset] = useState<any | null>(null)

  const [hoursForm, setHoursForm] = useState({
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as string[],
    open_time: '09:00',
    close_time: '18:00',
    break_start: '',
    break_end: '',
  })

  const [deliveryForm, setDeliveryForm] = useState({
    delivery_mode: 'platform' as 'platform' | 'restaurant' | 'both',
    preparation_time_minutes: '',
    delivery_fee_cents: '',
    minimum_order_cents: '',
  })

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })

  useEffect(() => {
    load()
  }, [])

  const marker = (profileForm.address_latitude && profileForm.address_longitude)
    ? { latitude: Number(profileForm.address_latitude), longitude: Number(profileForm.address_longitude) }
    : null

  const initialRegion = {
    latitude: marker?.latitude ?? 14.5995,
    longitude: marker?.longitude ?? 120.9842,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  }

  async function applyAddressFromCoordinates(latitude: number, longitude: number) {
    setProfileForm((prev) => ({
      ...prev,
      address_latitude: String(latitude),
      address_longitude: String(longitude),
    }))

    try {
      setResolvingAddress(true)
      const geo = await reverseGeocodeWithNominatim(latitude, longitude)
      setProfileForm((prev) => ({
        ...prev,
        address_latitude: String(latitude),
        address_longitude: String(longitude),
        address_line1: geo.street || prev.address_line1,
        address_city: geo.city || prev.address_city,
        address_state: geo.province || prev.address_state,
        address_postal_code: geo.postalCode || prev.address_postal_code,
        address_country: geo.country || prev.address_country,
      }))
    } catch (e) {
      // Keep lat/lng set even when reverse geocoding fails.
    } finally {
      setResolvingAddress(false)
    }
  }

  async function handleUseCurrentLocationForAddress() {
    try {
      setLocatingAddress(true)
      const { latitude, longitude } = await getCurrentPositionAsync()
      await applyAddressFromCoordinates(latitude, longitude)
      toast.show({ message: 'Address updated from current location', type: 'success' })
    } catch (e: any) {
      Alert.alert('Location Error', e?.message || 'Failed to get current location')
    } finally {
      setLocatingAddress(false)
    }
  }

  async function load() {
    try {
      const token = await SecureStore.getItemAsync('token')
      const data = await getSettings(token || undefined)
      const settings = data?.settings || null
      setProfile(settings)
      if (settings) {
        setProfileForm({
          name: settings.name || '',
          description: settings.description || '',
          phone: settings.phone || '',
          cuisine_type: settings.cuisine_type || '',
          logo_url: settings.logo_url || '',
          cover_image_url: settings.cover_image_url || '',
          address_line1: settings.address?.line1 || '',
          address_city: settings.address?.city || '',
          address_state: settings.address?.state || '',
          address_postal_code: settings.address?.postal_code || '',
          address_country: settings.address?.country || 'Philippines',
          address_latitude: settings.address?.latitude != null ? String(settings.address.latitude) : '',
          address_longitude: settings.address?.longitude != null ? String(settings.address.longitude) : '',
        })

        const hours = Array.isArray(settings.hours) ? settings.hours : []
        const openRows = hours.filter((h: any) => Number(h?.is_closed || 0) === 0)
        const dayMap: Record<number, string> = {
          1: 'Mon',
          2: 'Tue',
          3: 'Wed',
          4: 'Thu',
          5: 'Fri',
          6: 'Sat',
          7: 'Sun',
        }
        const days = openRows
          .map((h: any) => dayMap[Number(h.day_of_week)])
          .filter((x: string | undefined): x is string => !!x)

        const first = openRows[0]
        setHoursForm({
          days: days.length > 0 ? days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          open_time: first?.open_time ? String(first.open_time).slice(0, 5) : '09:00',
          close_time: first?.close_time ? String(first.close_time).slice(0, 5) : '18:00',
          break_start: first?.break_start ? String(first.break_start).slice(0, 5) : '',
          break_end: first?.break_end ? String(first.break_end).slice(0, 5) : '',
        })

        setDeliveryForm({
          delivery_mode: (settings.delivery_mode || 'platform') as 'platform' | 'restaurant' | 'both',
          preparation_time_minutes: String(settings.preparation_time_minutes ?? ''),
          delivery_fee_cents: String(settings.delivery_fee_cents ?? ''),
          minimum_order_cents: String(settings.minimum_order_cents ?? ''),
        })
      }
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to load settings'
      toast.show({ message: msg, type: 'error' })
    }
  }

  async function pickImage(kind: 'logo' | 'cover') {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: false,
    })
    if (res.canceled || !res.assets?.length) return
    if (kind === 'logo') setLogoAsset(res.assets[0])
    else setCoverAsset(res.assets[0])
  }

  function toFile(asset: any, fallbackName: string) {
    const uri = asset?.uri
    if (!uri) return null
    const name = uri.split('/').pop() || fallbackName
    const ext = (name.split('.').pop() || 'jpg').toLowerCase()
    const type = asset?.mimeType || (ext === 'png' ? 'image/png' : 'image/jpeg')
    return { uri, name, type }
  }

  async function saveProfile() {
    if (!profileForm.name.trim()) {
      toast.show({ message: 'Restaurant name is required', type: 'error' })
      return
    }
    try {
      setSaving(true)
      const token = await SecureStore.getItemAsync('token')
      const form = new FormData()
      form.append('name', profileForm.name)
      form.append('description', profileForm.description)
      form.append('phone', profileForm.phone)
      form.append('cuisine_type', profileForm.cuisine_type)
      form.append('address_line1', profileForm.address_line1)
      form.append('address_city', profileForm.address_city)
      form.append('address_state', profileForm.address_state)
      form.append('address_postal_code', profileForm.address_postal_code)
      form.append('address_country', profileForm.address_country)
      form.append('address_latitude', profileForm.address_latitude)
      form.append('address_longitude', profileForm.address_longitude)

      const logo = toFile(logoAsset, `logo-${Date.now()}.jpg`)
      const cover = toFile(coverAsset, `cover-${Date.now()}.jpg`)
      if (logo) {
        // @ts-ignore React Native file object
        form.append('logo', logo)
      }
      if (cover) {
        // @ts-ignore React Native file object
        form.append('cover', cover)
      }

      const data = await updateRestaurantProfile(form, token || undefined)
      const settings = data?.settings
      if (settings) {
        setProfile(settings)
        setProfileForm((prev) => ({
          ...prev,
          logo_url: settings.logo_url || prev.logo_url,
          cover_image_url: settings.cover_image_url || prev.cover_image_url,
          address_line1: settings.address?.line1 || prev.address_line1,
          address_city: settings.address?.city || prev.address_city,
          address_state: settings.address?.state || prev.address_state,
          address_postal_code: settings.address?.postal_code || prev.address_postal_code,
          address_country: settings.address?.country || prev.address_country,
          address_latitude: settings.address?.latitude != null ? String(settings.address.latitude) : prev.address_latitude,
          address_longitude: settings.address?.longitude != null ? String(settings.address.longitude) : prev.address_longitude,
        }))
      }
      setLogoAsset(null)
      setCoverAsset(null)
      toast.show({ message: 'Restaurant profile updated', type: 'success' })
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to update profile'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function saveHours() {
    if (hoursForm.days.length === 0) {
      toast.show({ message: 'Select at least one operating day', type: 'error' })
      return
    }
    if (!hoursForm.open_time || !hoursForm.close_time) {
      toast.show({ message: 'Open and close time are required', type: 'error' })
      return
    }
    try {
      setSaving(true)
      const token = await SecureStore.getItemAsync('token')
      await updateOperatingHours({
        days: hoursForm.days,
        open_time: hoursForm.open_time,
        close_time: hoursForm.close_time,
        break_start: hoursForm.break_start || undefined,
        break_end: hoursForm.break_end || undefined,
      }, token || undefined)
      toast.show({ message: 'Operating hours updated', type: 'success' })
      await load()
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to update hours'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function saveDelivery() {
    try {
      setSaving(true)
      const token = await SecureStore.getItemAsync('token')
      await updateDeliverySettings({
        delivery_mode: deliveryForm.delivery_mode,
        preparation_time_minutes: Number(deliveryForm.preparation_time_minutes || 0),
        delivery_fee_cents: Number(deliveryForm.delivery_fee_cents || 0),
        minimum_order_cents: Number(deliveryForm.minimum_order_cents || 0),
      }, token || undefined)
      toast.show({ message: 'Delivery settings updated', type: 'success' })
      await load()
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to update delivery settings'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function savePassword() {
    if (!passwordForm.current_password || !passwordForm.new_password || !passwordForm.confirm_password) {
      toast.show({ message: 'All password fields are required', type: 'error' })
      return
    }
    if (passwordForm.new_password.length < 6) {
      toast.show({ message: 'New password must be at least 6 characters', type: 'error' })
      return
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.show({ message: 'New password and confirm password do not match', type: 'error' })
      return
    }
    try {
      setSaving(true)
      const token = await SecureStore.getItemAsync('token')
      await changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      }, token || undefined)
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
      toast.show({ message: 'Password changed successfully', type: 'success' })
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to change password'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  function toggleDay(day: string) {
    setHoursForm((prev) => {
      const has = prev.days.includes(day)
      return {
        ...prev,
        days: has ? prev.days.filter((d) => d !== day) : [...prev.days, day],
      }
    })
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.light.background }}>
      <Header title="Settings" />
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
        {profile ? (
          <Card style={{ marginBottom: 10 }}>
            <Text style={{ fontWeight: '700' }}>{profile.name || 'Restaurant'}</Text>
            <Text style={{ color: Colors.light.textSecondary, marginTop: 6 }}>{profile.phone || 'No phone set'}</Text>
            <Text style={{ color: Colors.light.textSecondary, marginTop: 6 }}>
              {profile?.address?.line1 ? `${profile.address.line1}${profile?.address?.city ? `, ${profile.address.city}` : ''}` : 'No address set'}
            </Text>
            <Text style={{ color: Colors.light.textSecondary, marginTop: 6 }}>{profile.status || 'active'}</Text>
          </Card>
        ) : null}

        {items.map((i) => (
          <TouchableOpacity key={i} style={{ marginBottom: 10 }} onPress={async () => {
            if (i === 'Logout') {
              try {
                await signOut()
                router.replace('/auth/login')
              } catch (e) {}
            } else {
              setActiveSection((prev) => prev === i ? '' : i)
            }
          }}>
            <Card>
              <Text style={{ fontWeight: '700' }}>{i}</Text>
            </Card>
          </TouchableOpacity>
        ))}

        {activeSection === 'Restaurant Profile' ? (
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Restaurant Profile</Text>
            <InputField label="Restaurant name" value={profileForm.name} onChangeText={(v) => setProfileForm({ ...profileForm, name: v })} placeholder="Restaurant name" />
            <InputField label="Phone" value={profileForm.phone} onChangeText={(v) => setProfileForm({ ...profileForm, phone: v })} placeholder="Phone" />
            <InputField label="Cuisine type" value={profileForm.cuisine_type} onChangeText={(v) => setProfileForm({ ...profileForm, cuisine_type: v })} placeholder="e.g. Filipino" />
            <InputField label="Address line" value={profileForm.address_line1} onChangeText={(v) => setProfileForm({ ...profileForm, address_line1: v })} placeholder="Street / building" />
            <InputField label="City" value={profileForm.address_city} onChangeText={(v) => setProfileForm({ ...profileForm, address_city: v })} placeholder="City" />
            <InputField label="Province / State" value={profileForm.address_state} onChangeText={(v) => setProfileForm({ ...profileForm, address_state: v })} placeholder="Province" />
            <InputField label="Postal code" value={profileForm.address_postal_code} onChangeText={(v) => setProfileForm({ ...profileForm, address_postal_code: v })} placeholder="Postal code" />
            <InputField label="Country" value={profileForm.address_country} onChangeText={(v) => setProfileForm({ ...profileForm, address_country: v })} placeholder="Country" />

            <Text style={styles.label}>Pin location on map</Text>
            <View style={styles.mapHolder}>
              {Platform.OS === 'web' ? (
                <View style={styles.mapFallback}>
                  <Text style={styles.mapFallbackText}>Map picker is available on native mobile only.</Text>
                </View>
              ) : (
                (() => {
                  try {
                    // eslint-disable-next-line @typescript-eslint/no-var-requires
                    const Maps = require('react-native-maps')
                    const MapView = Maps.default || Maps
                    const Marker = Maps.Marker

                    return (
                      <MapView
                        style={styles.map}
                        initialRegion={initialRegion}
                        onPress={(e: any) => {
                          const { latitude, longitude } = e.nativeEvent.coordinate
                          void applyAddressFromCoordinates(latitude, longitude)
                        }}
                      >
                        {marker ? (
                          <Marker
                            coordinate={marker}
                            draggable
                            onDragEnd={(e: any) => {
                              const { latitude, longitude } = e.nativeEvent.coordinate
                              void applyAddressFromCoordinates(latitude, longitude)
                            }}
                          />
                        ) : null}
                      </MapView>
                    )
                  } catch (e) {
                    return (
                      <View style={styles.mapFallback}>
                        <Text style={styles.mapFallbackText}>Map library not installed. Run: expo install react-native-maps</Text>
                      </View>
                    )
                  }
                })()
              )}
            </View>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleUseCurrentLocationForAddress} disabled={locatingAddress}>
              <Text style={styles.secondaryButtonText}>{locatingAddress ? 'Locating...' : 'Use Current Location'}</Text>
            </TouchableOpacity>
            {resolvingAddress ? <Text style={styles.resolvingText}>Fetching address details from map location...</Text> : null}

            <InputField label="Latitude" value={profileForm.address_latitude} onChangeText={(v) => setProfileForm({ ...profileForm, address_latitude: v })} placeholder="Latitude" />
            <InputField label="Longitude" value={profileForm.address_longitude} onChangeText={(v) => setProfileForm({ ...profileForm, address_longitude: v })} placeholder="Longitude" />
            <Text style={styles.label}>Description</Text>
            <TextInput
              value={profileForm.description}
              onChangeText={(v) => setProfileForm({ ...profileForm, description: v })}
              placeholder="Restaurant description"
              placeholderTextColor={Colors.light.textSecondary}
              style={styles.textArea}
              multiline
              numberOfLines={4}
            />

            <Text style={styles.label}>Logo</Text>
            {(logoAsset?.uri || profileForm.logo_url) ? (
              <Image source={{ uri: logoAsset?.uri || profileForm.logo_url }} style={styles.logoPreview} />
            ) : <Text style={styles.muted}>No logo set</Text>}
            <TouchableOpacity style={styles.secondaryButton} onPress={() => pickImage('logo')}>
              <Text style={styles.secondaryButtonText}>Replace Logo</Text>
            </TouchableOpacity>

            <Text style={styles.label}>Cover image</Text>
            {(coverAsset?.uri || profileForm.cover_image_url) ? (
              <Image source={{ uri: coverAsset?.uri || profileForm.cover_image_url }} style={styles.coverPreview} />
            ) : <Text style={styles.muted}>No cover image set</Text>}
            <TouchableOpacity style={styles.secondaryButton} onPress={() => pickImage('cover')}>
              <Text style={styles.secondaryButtonText}>Replace Cover Image</Text>
            </TouchableOpacity>

            <PrimaryButton title={saving ? 'Saving...' : 'Save Profile'} onPress={saveProfile} />
          </Card>
        ) : null}

        {activeSection === 'Operating Hours' ? (
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Operating Hours</Text>
            <Text style={styles.label}>Operating days</Text>
            <View style={styles.dayWrap}>
              {dayLabels.map((day) => {
                const selected = hoursForm.days.includes(day)
                return (
                  <TouchableOpacity
                    key={day}
                    onPress={() => toggleDay(day)}
                    style={[styles.dayChip, selected ? styles.dayChipActive : null]}
                  >
                    <Text style={[styles.dayChipText, selected ? styles.dayChipTextActive : null]}>{day}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
            <InputField label="Open time (HH:MM)" value={hoursForm.open_time} onChangeText={(v) => setHoursForm({ ...hoursForm, open_time: v })} placeholder="09:00" />
            <InputField label="Close time (HH:MM)" value={hoursForm.close_time} onChangeText={(v) => setHoursForm({ ...hoursForm, close_time: v })} placeholder="18:00" />
            <InputField label="Break start (optional)" value={hoursForm.break_start} onChangeText={(v) => setHoursForm({ ...hoursForm, break_start: v })} placeholder="13:00" />
            <InputField label="Break end (optional)" value={hoursForm.break_end} onChangeText={(v) => setHoursForm({ ...hoursForm, break_end: v })} placeholder="14:00" />
            <PrimaryButton title={saving ? 'Saving...' : 'Save Operating Hours'} onPress={saveHours} />
          </Card>
        ) : null}

        {activeSection === 'Delivery Settings' ? (
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Delivery Settings</Text>
            <Text style={styles.label}>Delivery mode</Text>
            <View style={styles.dayWrap}>
              {(['platform', 'restaurant', 'both'] as const).map((mode) => {
                const selected = deliveryForm.delivery_mode === mode
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setDeliveryForm({ ...deliveryForm, delivery_mode: mode })}
                    style={[styles.dayChip, selected ? styles.dayChipActive : null]}
                  >
                    <Text style={[styles.dayChipText, selected ? styles.dayChipTextActive : null]}>{mode}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
            <InputField label="Preparation time (minutes)" value={deliveryForm.preparation_time_minutes} onChangeText={(v) => setDeliveryForm({ ...deliveryForm, preparation_time_minutes: v })} placeholder="20" />
            <InputField label="Delivery fee (cents)" value={deliveryForm.delivery_fee_cents} onChangeText={(v) => setDeliveryForm({ ...deliveryForm, delivery_fee_cents: v })} placeholder="5000" />
            <InputField label="Minimum order (cents)" value={deliveryForm.minimum_order_cents} onChangeText={(v) => setDeliveryForm({ ...deliveryForm, minimum_order_cents: v })} placeholder="15000" />
            <PrimaryButton title={saving ? 'Saving...' : 'Save Delivery Settings'} onPress={saveDelivery} />
          </Card>
        ) : null}

        {activeSection === 'Change Password' ? (
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Change Password</Text>
            <InputField label="Current password" value={passwordForm.current_password} onChangeText={(v) => setPasswordForm({ ...passwordForm, current_password: v })} placeholder="Current password" secure />
            <InputField label="New password" value={passwordForm.new_password} onChangeText={(v) => setPasswordForm({ ...passwordForm, new_password: v })} placeholder="New password" secure />
            <InputField label="Confirm password" value={passwordForm.confirm_password} onChangeText={(v) => setPasswordForm({ ...passwordForm, confirm_password: v })} placeholder="Confirm password" secure />
            <PrimaryButton title={saving ? 'Saving...' : 'Change Password'} onPress={savePassword} />
          </Card>
        ) : null}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionCard: { marginTop: 4, marginBottom: 16, gap: 6 },
  sectionTitle: { fontWeight: '700', fontSize: 16, marginBottom: 6, color: Colors.light.text },
  label: { marginTop: 8, marginBottom: 8, color: Colors.light.textSecondary, fontWeight: '600' },
  muted: { color: Colors.light.textSecondary, marginBottom: 8 },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    backgroundColor: Colors.light.card,
    color: Colors.light.text,
    marginBottom: 8,
  },
  logoPreview: { width: 90, height: 90, borderRadius: 10, marginBottom: 8, backgroundColor: '#eee' },
  coverPreview: { width: '100%', height: 130, borderRadius: 10, marginBottom: 8, backgroundColor: '#eee' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  secondaryButtonText: { color: Colors.light.text, fontWeight: '600' },
  mapHolder: {
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
  },
  map: { ...StyleSheet.absoluteFillObject },
  mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 14 },
  mapFallbackText: { color: Colors.light.textSecondary, textAlign: 'center' },
  resolvingText: { color: Colors.light.textSecondary, fontSize: 12, marginBottom: 8 },
  dayWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  dayChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.background,
  },
  dayChipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  dayChipText: { color: Colors.light.text, fontWeight: '600' },
  dayChipTextActive: { color: '#fff' },
})
