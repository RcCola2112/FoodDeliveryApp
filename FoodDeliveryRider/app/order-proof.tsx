import { useFocusEffect } from '@react-navigation/native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { api } from '../services/api';
import { getSession } from '../services/session';
import type { RiderOrder, RiderSession } from '../services/types';
import colors from '../theme/colors';

export default function OrderProof() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const router = useRouter();
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';

  const [session, setSession] = useState<RiderSession | null>(null);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [proofUri, setProofUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadData() {
        try {
          setLoading(true);
          setError(null);

          const activeSession = await getSession();
          if (!activeSession) {
            router.replace('/(auth)/login');
            return;
          }

          const response = await api.getOrder(orderId);

          if (!active) {
            return;
          }

          setSession(activeSession);
          setOrder(response);
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load drop-off confirmation.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void loadData();

      return () => {
        active = false;
      };
    }, [orderId, router])
  );

  const captureProof = async () => {
    try {
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
      if (!cameraPermission.granted) {
        Alert.alert('Camera permission needed', 'Please allow camera access to capture proof of delivery.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.7,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      setProofUri(result.assets[0].uri);
    } catch (captureError) {
      setError(captureError instanceof Error ? captureError.message : 'Unable to open camera.');
    }
  };

  const completeDelivery = async () => {
    if (!order || !session) {
      return;
    }

    if (!proofUri) {
      Alert.alert('Proof required', 'Take a photo of the order before completing delivery.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const uploadedProofUrl = await api.uploadDeliveryProof(proofUri);
      await api.deliverOrder(order.id, session.userId, {
        imageUrl: uploadedProofUrl,
      });
      router.replace('/(tabs)/orders');
    } catch (deliverError) {
      setError(deliverError instanceof Error ? deliverError.message : 'Unable to complete delivery.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Proof of Delivery' }} />

      <View style={styles.infoCard}>
        <Text style={styles.title}>Final Step</Text>
        <Text style={styles.meta}>Take a clear photo of the delivered order as proof.</Text>
        <Text style={styles.meta}>Order ID: {order.id}</Text>
      </View>

      <TouchableOpacity style={styles.secondaryButton} onPress={() => void captureProof()}>
        <Text style={styles.secondaryButtonText}>{proofUri ? 'Retake Photo' : 'Take a Photo'}</Text>
      </TouchableOpacity>

      <View style={styles.previewCard}>
        {proofUri ? (
          <Image source={{ uri: proofUri }} style={styles.previewImage} resizeMode="cover" />
        ) : (
          <View style={styles.previewEmpty}>
            <Text style={styles.meta}>No photo captured yet.</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, (!proofUri || submitting) && styles.buttonDisabled]}
        onPress={() => void completeDelivery()}
        disabled={!proofUri || submitting}
      >
        <Text style={styles.primaryButtonText}>{submitting ? 'Submitting...' : 'Order Delivered'}</Text>
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight, padding: 16, gap: 12 },
  centered: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center', padding: 16 },
  infoCard: { backgroundColor: colors.cardBackground, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12 },
  title: { color: colors.textPrimary, fontWeight: '700', fontSize: 18 },
  meta: { color: colors.textSecondary, marginTop: 6 },
  secondaryButton: { backgroundColor: colors.deepBlue, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  secondaryButtonText: { color: colors.cardBackground, fontWeight: '700', fontSize: 16 },
  previewCard: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.cardBackground },
  previewImage: { width: '100%', height: '100%' },
  previewEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { backgroundColor: colors.success, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryButtonText: { color: colors.cardBackground, fontWeight: '700', fontSize: 18 },
  buttonDisabled: { opacity: 0.6 },
  errorText: { color: colors.danger, textAlign: 'center' },
});
