import React, { useContext, useMemo, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity, Alert, Platform, ScrollView } from 'react-native'
import { Colors } from '@/constants/theme'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { SignupContext } from '@/context/SignupContext'
import { ToastContext } from '@/context/ToastContext'
import { useRouter } from 'expo-router'
import StepHeader from '@/components/ui/StepHeader'
import { reverseGeocodeWithNominatim } from '@/services/geocoding'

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

export default function SignupStep3() {
  const { address, setAddress, updateStepData } = useContext(SignupContext)
  const toast = useContext(ToastContext)
  const router = useRouter()
  const [errors, setErrors] = useState<any>({})
  const [locating, setLocating] = useState(false)
  const [resolvingAddress, setResolvingAddress] = useState(false)

  const marker = useMemo(() => {
    if (address.lat && address.lng) {
      return { latitude: Number(address.lat), longitude: Number(address.lng) }
    }
    return null
  }, [address.lat, address.lng])

  const initialRegion = useMemo(() => ({
    latitude: marker?.latitude ?? 14.5995,
    longitude: marker?.longitude ?? 120.9842,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  }), [marker])

  const applyAddressFromCoordinates = async (lat: number, lng: number) => {
    setAddress({ ...address, lat, lng })
    updateStepData('address', { lat, lng })

    try {
      setResolvingAddress(true)
      const geo = await reverseGeocodeWithNominatim(lat, lng)
      const merged = {
        ...address,
        lat,
        lng,
        street: geo.street ?? address.street,
        barangay: geo.barangay ?? address.barangay,
        city: geo.city ?? address.city,
        province: geo.province ?? address.province,
        zip: geo.postalCode ?? address.zip,
      }
      setAddress(merged)
      updateStepData('address', {
        lat,
        lng,
        street: merged.street,
        barangay: merged.barangay,
        city: merged.city,
        province: merged.province,
        zip: merged.zip,
      })
    } catch (e) {
      // Keep selected coordinates even when reverse geocoding fails.
    } finally {
      setResolvingAddress(false)
    }
  }

  const handleUseCurrentLocation = async () => {
    try {
      setLocating(true)
      const { latitude, longitude } = await getCurrentPositionAsync()
      await applyAddressFromCoordinates(latitude, longitude)
      toast.show({ message: 'Location selected from current GPS', type: 'success' })
    } catch (e: any) {
      const msg = e?.message || 'Failed to get current location'
      Alert.alert('Location Error', msg)
    } finally {
      setLocating(false)
    }
  }

  const validate = () => {
    const next: any = {}
    if (!address.street?.trim()) next.street = 'Street is required'
    if (!address.city?.trim()) next.city = 'City is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleNext = () => {
    if (!validate()) return
    updateStepData('address', address)
    toast.show({ message: 'Address saved', type: 'success' })
    router.push('/signup/step4-hours')
  }

  return (
    <View style={styles.page}>
      <StepHeader step={3} total={7} title="Address" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.card}>
        <InputField label="Street" value={address.street} onChangeText={(v)=>{ setAddress({...address, street: v}); updateStepData('address',{ street: v }) }} placeholder="Street" error={errors.street} />
        <InputField label="Barangay" value={address.barangay} onChangeText={(v)=>{ setAddress({...address, barangay: v}); updateStepData('address',{ barangay: v }) }} placeholder="Barangay" />
        <InputField label="City" value={address.city} onChangeText={(v)=>{ setAddress({...address, city: v}); updateStepData('address',{ city: v }) }} placeholder="City" error={errors.city} />
        <InputField label="Province" value={address.province} onChangeText={(v)=>{ setAddress({...address, province: v}); updateStepData('address',{ province: v }) }} placeholder="Province" />
        <InputField label="ZIP Code" value={address.zip} onChangeText={(v)=>{ setAddress({...address, zip: v}); updateStepData('address',{ zip: v }) }} placeholder="ZIP Code" />

        <Text style={styles.mapLabel}>Pin location on map</Text>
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

        <TouchableOpacity onPress={handleUseCurrentLocation} style={styles.locationBtn} disabled={locating}>
          <Text style={styles.locationBtnText}>{locating ? 'Locating...' : 'Use Current Location'}</Text>
        </TouchableOpacity>
        {resolvingAddress ? <Text style={styles.resolvingText}>Fetching address details from map location...</Text> : null}

        <InputField label="Latitude" value={address.lat ? String(address.lat) : ''} onChangeText={(v)=>setAddress({...address, lat: parseFloat(v) || null})} placeholder="Latitude" />
        <InputField label="Longitude" value={address.lng ? String(address.lng) : ''} onChangeText={(v)=>setAddress({...address, lng: parseFloat(v) || null})} placeholder="Longitude" />

        <PrimaryButton title="Next" onPress={handleNext} />
        <TouchableOpacity style={{ marginTop: 10 }} onPress={()=>router.back()}>
          <Text style={{ color: '#777', textAlign: 'center', marginTop: 8 }}>Back</Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background, padding: 16 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  card: { backgroundColor: Colors.light.card, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 3 },
  mapLabel: { marginBottom: 8, fontWeight: '600', color: Colors.light.text },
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
  locationBtn: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: Colors.light.background,
  },
  locationBtnText: { color: Colors.light.text, fontWeight: '700' },
  resolvingText: { color: Colors.light.textSecondary, fontSize: 12, marginBottom: 10 },
})
