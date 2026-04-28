import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { AddressInput, addNewAddress, getAddresses, updateAddress } from '@/lib/address';
import type { ReverseGeocodeAddress } from '@/services/geocoding';
import { reverseGeocodeWithNominatim } from '@/services/geocoding';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

type AddressFormState = {
  label: string;
  recipientName: string;
  contactNumber: string;
  houseNumber: string;
  buildingName: string;
  street: string;
  barangay: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  deliveryNote: string;
  latitude: number | null;
  longitude: number | null;
};

const INITIAL_FORM: AddressFormState = {
  label: '',
  recipientName: '',
  contactNumber: '',
  houseNumber: '',
  buildingName: '',
  street: '',
  barangay: '',
  city: '',
  province: '',
  postalCode: '',
  country: 'Philippines',
  deliveryNote: '',
  latitude: null,
  longitude: null,
};

function buildReadableDetails(form: AddressFormState): string {
  const lineOne = [form.houseNumber, form.buildingName, form.street].filter(Boolean).join(' ');
  const lineTwo = [form.barangay, form.city, form.province].filter(Boolean).join(', ');
  const lineThree = [form.postalCode, form.country].filter(Boolean).join(' ');
  return [lineOne, lineTwo, lineThree].filter(Boolean).join(', ');
}

function splitLineOne(line1: string | undefined): { houseNumber: string; buildingName: string; street: string } {
  const parts = String(line1 || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { houseNumber: '', buildingName: '', street: '' };
  }

  if (parts.length === 1) {
    return { houseNumber: parts[0], buildingName: '', street: '' };
  }

  if (parts.length === 2) {
    return { houseNumber: parts[0], buildingName: '', street: parts[1] };
  }

  return {
    houseNumber: parts[0],
    buildingName: parts[1],
    street: parts.slice(2).join(' '),
  };
}

export default function CreateAddressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const [form, setForm] = useState<AddressFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const tint = useThemeColor({}, 'tint');
  const textColor = useThemeColor({}, 'text');
  const placeholderColor = useThemeColor({}, 'tabIconDefault');
  const border = useThemeColor({}, 'border');

  const composedAddress = useMemo(() => buildReadableDetails(form), [form]);

  const [marker, setMarker] = useState<{ latitude: number; longitude: number } | null>(
    form.latitude && form.longitude ? { latitude: form.latitude, longitude: form.longitude } : null
  );

  function updateField<K extends keyof AddressFormState>(key: K, value: AddressFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validateForm(): string | null {
    if (!form.label.trim()) {
      return 'Please enter an address label (Home, Work, etc).';
    }
    if (!form.street.trim() && !form.barangay.trim() && !form.city.trim() && !form.province.trim()) {
      return 'Please provide at least street/barangay/city/province details.';
    }
    return null;
  }

  function getCurrentPositionAsync(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation is not available on this device.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(new Error(error.message || 'Unable to get current location.'));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000,
        }
      );
    });
  }

  async function handleUseCurrentLocation() {
    try {
      setAutofilling(true);
      const { latitude, longitude } = await getCurrentPositionAsync();
      await autofillFromCoordinates(latitude, longitude, true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get your current location.';
      Alert.alert('Location Error', message);
    } finally {
      setAutofilling(false);
    }
  }

  async function handleSaveAddress() {
    const validationError = validateForm();
    if (validationError) {
      Alert.alert('Missing details', validationError);
      return;
    }

    try {
      setSaving(true);

      const payload: AddressInput = {
        label: form.label,
        recipientName: form.recipientName,
        contactNumber: form.contactNumber,
        houseNumber: form.houseNumber,
        buildingName: form.buildingName,
        street: form.street,
        barangay: form.barangay,
        city: form.city,
        province: form.province,
        postalCode: form.postalCode,
        country: form.country,
        deliveryNote: form.deliveryNote,
        latitude: form.latitude,
        longitude: form.longitude,
        details: composedAddress,
      };

      if (editingId) {
        await updateAddress(editingId, payload);
      } else {
        await addNewAddress(payload);
      }
      Alert.alert('Success', editingId ? 'Address updated.' : 'Address added successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save address. Please try again.';
      if (String(message).toLowerCase().includes('not authenticated')) {
        Alert.alert('Session expired', 'Please sign in again, then try adding your address.');
      } else {
        Alert.alert('Error', message || 'Failed to save address. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const idParam = typeof params.id === 'string' ? params.id : undefined;
    if (!idParam) return;

    const found = getAddresses().find((a) => a.id === idParam);
    if (!found) return;

    const parsedLineOne = splitLineOne(found.details?.split(',')?.[0]);

    setEditingId(found.id);
    setForm((prev) => ({
      ...prev,
      label: found.label ?? prev.label,
      recipientName: found.recipientName ?? prev.recipientName,
      contactNumber: found.contactNumber ?? prev.contactNumber,
      houseNumber: found.houseNumber ?? parsedLineOne.houseNumber ?? prev.houseNumber,
      buildingName: found.buildingName ?? parsedLineOne.buildingName ?? prev.buildingName,
      street: found.street ?? parsedLineOne.street ?? prev.street,
      barangay: found.barangay ?? prev.barangay,
      city: found.city ?? prev.city,
      province: found.province ?? prev.province,
      postalCode: found.postalCode ?? prev.postalCode,
      country: found.country ?? prev.country,
      deliveryNote: found.deliveryNote ?? prev.deliveryNote,
      latitude: found.latitude ?? prev.latitude,
      longitude: found.longitude ?? prev.longitude,
    }));

    if (found.latitude && found.longitude) {
      setMarker({ latitude: found.latitude, longitude: found.longitude });
    }
  }, [params.id]);

  async function handleUsePinnedLocation() {
    if (!marker) {
      Alert.alert('No pinned location', 'Please enable map pin or use current location first.');
      return;
    }

    try {
      await autofillFromCoordinates(marker.latitude, marker.longitude, true);
    } catch (err) {
      Alert.alert('Geocode error', 'Failed to reverse geocode pinned location.');
    }
  }

  async function autofillFromCoordinates(latitude: number, longitude: number, showAlert = false) {
    const data: ReverseGeocodeAddress = await reverseGeocodeWithNominatim(latitude, longitude);
    setMarker({ latitude, longitude });
    setForm((prev) => ({
      ...prev,
      latitude,
      longitude,
      houseNumber: data.houseNumber ?? prev.houseNumber,
      buildingName: data.buildingName ?? prev.buildingName,
      street: data.street ?? prev.street,
      barangay: data.barangay ?? prev.barangay,
      city: data.city ?? prev.city,
      province: data.province ?? prev.province,
      postalCode: data.postalCode ?? prev.postalCode,
      country: data.country ?? prev.country,
    }));

    if (showAlert) {
      Alert.alert('Location captured', 'Address fields were auto-filled from the map location. You can still edit them.');
    }
  }

  async function handleMarkerDragEnd(e: any) {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    try {
      await autofillFromCoordinates(latitude, longitude);
    } catch (err) {
      // ignore geocoding errors from drag
    }
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={tint} />
          </TouchableOpacity>
          <ThemedText type="title" style={styles.headerTitle}>
            {editingId ? 'Edit Address' : 'Create Address'}
          </ThemedText>
          <View style={styles.backButton} />
        </View>

        <Card style={styles.formCard}>
          <ThemedText type="defaultSemiBold">Address Label</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Home / Work"
            placeholderTextColor={placeholderColor}
            value={form.label}
            onChangeText={(value) => updateField('label', value)}
          />

          <ThemedText type="defaultSemiBold">Recipient Name</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Juan Dela Cruz"
            placeholderTextColor={placeholderColor}
            value={form.recipientName}
            onChangeText={(value) => updateField('recipientName', value)}
          />

          <ThemedText type="defaultSemiBold">Phone Number</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="09xx xxx xxxx"
            placeholderTextColor={placeholderColor}
            keyboardType="phone-pad"
            value={form.contactNumber}
            onChangeText={(value) => updateField('contactNumber', value)}
          />
        </Card>

        <Card style={styles.formCard}>
          <View style={styles.rowBetween}>
            <ThemedText type="defaultSemiBold">Pin Location on Map</ThemedText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button variant="outline" onPress={handleUseCurrentLocation} disabled={autofilling}>
                {autofilling ? 'Locating...' : 'Use Current Location'}
              </Button>
              <Button variant="ghost" onPress={handleUsePinnedLocation} disabled={!marker}>
                Use Pinned Location
              </Button>
            </View>
          </View>

          <ThemedText style={styles.helperText}>
            Interactive map powered by OpenStreetMap tiles. Drag the pin to set exact location.
          </ThemedText>

          {/* Map container: dynamically require react-native-maps to avoid hard crash if not installed */}
          <View style={styles.mapHolder}>
            {Platform.OS === 'web' ? (
              <View style={styles.mapFallback}>
                <ThemedText>Interactive map is not supported on web. Install react-native-maps for native apps.</ThemedText>
              </View>
            ) : (
              (() => {
                try {
                  // require at runtime so app doesn't crash if the lib isn't installed
                  // eslint-disable-next-line @typescript-eslint/no-var-requires
                  const Maps = require('react-native-maps');
                  const MapView = Maps.default || Maps;
                  const { Marker, UrlTile } = Maps;

                  const initialRegion = {
                    latitude: marker?.latitude ?? form.latitude ?? 14.5995,
                    longitude: marker?.longitude ?? form.longitude ?? 120.9842,
                    latitudeDelta: 0.02,
                    longitudeDelta: 0.02,
                  };

                  return (
                    <MapView
                      style={styles.map}
                      initialRegion={initialRegion}
                      onPress={(e: any) => {
                        const { latitude, longitude } = e.nativeEvent.coordinate;
                        void autofillFromCoordinates(latitude, longitude);
                      }}
                    >
                      <UrlTile urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
                      {marker ? (
                        <Marker
                          coordinate={marker}
                          draggable
                          onDragEnd={handleMarkerDragEnd}
                        />
                      ) : null}
                    </MapView>
                  );
                } catch (e) {
                  return (
                    <View style={styles.mapFallback}>
                      <ThemedText>Install react-native-maps to enable interactive map.</ThemedText>
                    </View>
                  );
                }
              })()
            )}
          </View>

          <View style={styles.coordsBox}>
            <ThemedText>Latitude: {marker?.latitude ?? form.latitude ?? 'NULL'}</ThemedText>
            <ThemedText>Longitude: {marker?.longitude ?? form.longitude ?? 'NULL'}</ThemedText>
          </View>

          <ThemedText type="defaultSemiBold">Composed Address Preview</ThemedText>
          <ThemedText>{composedAddress || 'No address yet'}</ThemedText>
        </Card>

        <Card style={styles.formCard}>
          <ThemedText type="defaultSemiBold">House / Building</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Blk 4 Lot 3, Building A"
            placeholderTextColor={placeholderColor}
            value={form.houseNumber}
            onChangeText={(value) => updateField('houseNumber', value)}
          />

          <ThemedText type="defaultSemiBold">Building Name (Optional)</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Green Tower"
            placeholderTextColor={placeholderColor}
            value={form.buildingName}
            onChangeText={(value) => updateField('buildingName', value)}
          />

          <ThemedText type="defaultSemiBold">Street</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Rizal Street"
            placeholderTextColor={placeholderColor}
            value={form.street}
            onChangeText={(value) => updateField('street', value)}
          />

          <ThemedText type="defaultSemiBold">Barangay</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Barangay Seis"
            placeholderTextColor={placeholderColor}
            value={form.barangay}
            onChangeText={(value) => updateField('barangay', value)}
          />

          <ThemedText type="defaultSemiBold">City</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Santa Rosa"
            placeholderTextColor={placeholderColor}
            value={form.city}
            onChangeText={(value) => updateField('city', value)}
          />

          <ThemedText type="defaultSemiBold">Province</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Laguna"
            placeholderTextColor={placeholderColor}
            value={form.province}
            onChangeText={(value) => updateField('province', value)}
          />

          <ThemedText type="defaultSemiBold">Postal Code</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="4026"
            placeholderTextColor={placeholderColor}
            keyboardType="number-pad"
            value={form.postalCode}
            onChangeText={(value) => updateField('postalCode', value)}
          />

          <ThemedText type="defaultSemiBold">Country</ThemedText>
          <TextInput
            style={[styles.input, { color: textColor, borderColor: border }]}
            placeholder="Philippines"
            placeholderTextColor={placeholderColor}
            value={form.country}
            onChangeText={(value) => updateField('country', value)}
          />

          <ThemedText type="defaultSemiBold">Delivery Notes</ThemedText>
          <TextInput
            style={[styles.input, styles.notesInput, { color: textColor, borderColor: border }]}
            placeholder="Blue gate beside sari-sari store"
            placeholderTextColor={placeholderColor}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={form.deliveryNote}
            onChangeText={(value) => updateField('deliveryNote', value)}
          />
        </Card>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <Button variant="primary" onPress={handleSaveAddress} disabled={saving}>
          {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
        </Button>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.medium,
    gap: Spacing.medium,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  formCard: {
    gap: Spacing.small,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radii.default,
    paddingHorizontal: Spacing.small,
    paddingVertical: 10,
  },
  notesInput: {
    minHeight: 90,
    paddingTop: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.small,
  },
  helperText: {
    fontSize: 12,
    opacity: 0.75,
  },
  coordsBox: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    padding: Spacing.small,
    gap: 4,
    backgroundColor: '#F8F9FB',
  },
  mapHolder: {
    height: 220,
    borderRadius: Radii.default,
    overflow: 'hidden',
    marginTop: Spacing.small,
    marginBottom: Spacing.small,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.medium,
  },
  buttonContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.medium,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
});
