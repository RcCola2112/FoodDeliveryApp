import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import ScreenHeader from '../../components/ScreenHeader';
import colors from '../../theme/colors';

import { api } from '../../services/api';
import { clearSession, getSession } from '../../services/session';
import type { RiderProfile } from '../../services/types';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const session = await getSession();

      if (!session) {
        router.replace('/(auth)/login');
        return;
      }

      const response = await api.getProfile(session.userId);
      setProfile(response);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load rider profile.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile])
  );

  const handleLogout = async () => {
    await clearSession();
    router.replace('/(auth)/login');
  };

  const profileImageUri = (profile as unknown as { profilePicture?: string | null; profile_picture?: string | null })?.profilePicture
    || (profile as unknown as { profilePicture?: string | null; profile_picture?: string | null })?.profile_picture
    || null;

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" subtitle="Account and rider performance" />
      <View style={styles.header}>
        <View style={styles.avatar}>
          {profileImageUri ? (
            <Image source={{ uri: profileImageUri }} style={styles.avatarImage} />
          ) : (
            <Text style={{ color: colors.cardBackground, fontWeight: '700' }}>{profile?.name?.slice(0, 2).toUpperCase() || 'RD'}</Text>
          )}
        </View>
        <View>
          <Text style={styles.name}>{profile?.name || 'Rider'}</Text>
          <Text style={styles.sub}>{(profile?.vehicle as any)?.type || 'Bike'} • {(profile?.vehicle as any)?.plate || 'Not set'}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statVal}>{profile?.rating || 0}</Text><Text style={styles.statLabel}>Rating</Text></View>
        <View style={styles.stat}><Text style={styles.statVal}>{(profile as any)?.totalDeliveries || 0}</Text><Text style={styles.statLabel}>Deliveries</Text></View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Email</Text>
        <Text style={styles.infoValue}>{profile?.email || 'Not set'}</Text>
        <Text style={styles.infoLabel}>Phone</Text>
        <Text style={styles.infoValue}>{profile?.phone || 'Not set'}</Text>
        <Text style={styles.infoLabel}>Status</Text>
        <Text style={styles.infoValue}>{(profile as any)?.status || 'Available'}</Text>
      </View>

      <PrimaryButton label="Refresh Profile" onPress={() => void loadProfile()} />
      <PrimaryButton label="Logout" onPress={() => void handleLogout()} tone="blue" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight, padding: 16 },
  centered: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatar: { width: 84, height: 84, borderRadius: 44, backgroundColor: colors.darkNavy, marginRight: 16, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: 84, height: 84, borderRadius: 44 },
  name: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  sub: { color: colors.textSecondary },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 16 },
  stat: { alignItems: 'center', flex: 1, backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, marginRight: 8, padding: 12, borderRadius: 10 },
  statVal: { color: colors.textPrimary, fontWeight: '700' },
  statLabel: { color: colors.textSecondary, marginTop: 6 },
  infoCard: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 14, borderRadius: 10 },
  infoLabel: { color: colors.textSecondary, marginTop: 8 },
  infoValue: { color: colors.textPrimary, marginTop: 4 },
  error: { color: colors.danger, marginTop: 12 },
});
