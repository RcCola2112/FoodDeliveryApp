import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View, ActivityIndicator } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import DefaultAvatar from '@/assets/images/profile.png';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getItem as storageGetItem } from '@/services/storage';
import { apiRequest } from '@/services/api';
import { removeItem as storageRemoveItem } from '@/services/storage';
import { setCartUser } from '@/lib/cart';

type User = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  profile_image?: string | null;
};

type MeResponse = {
  ok?: boolean;
  user?: User;
} | User;

const MENU_ITEMS = [
  { icon: 'receipt-outline', label: 'My Orders', href: '/orders' },
  { icon: 'heart-outline', label: 'Favorites', href: '/favorites' },
  { icon: 'location-outline', label: 'Addresses', href: '/addresses' },
  { icon: 'card-outline', label: 'Payment Methods', href: null },
  { icon: 'notifications-outline', label: 'Notifications', href: '/notifications' },
  { icon: 'help-circle-outline', label: 'Help & Support', href: null },
] as const;

export default function ProfileScreen() {
  const router = useRouter();
  const tint = useThemeColor({}, 'tint');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const token = await storageGetItem('token');
      if (token) {
        const meResponse = await apiRequest<MeResponse>('/auth/me.php', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const me = (meResponse as any)?.user ?? meResponse;
        if (me && typeof me === 'object') {
          setUser(me as User);
          setCartUser((me as User).id || null);
          return;
        }
      }

      const raw = await storageGetItem('user');
      if (raw) {
        const parsed = JSON.parse(raw) as User;
        setUser(parsed);
        setCartUser(parsed?.id || null);
      } else {
        setUser(null);
        setCartUser(null);
      }
    } catch {
      const raw = await storageGetItem('user');
      if (raw) {
        const parsed = JSON.parse(raw) as User;
        setUser(parsed);
        setCartUser(parsed?.id || null);
      } else {
        setUser(null);
        setCartUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Account</ThemedText>

      <Card style={styles.profileCard}>
        {loading ? (
          <ActivityIndicator />
        ) : (
          <>
            <Image
              source={user?.profile_image ? { uri: user.profile_image } : DefaultAvatar}
              style={styles.avatar}
            />
            <ThemedText type="defaultSemiBold">{user?.name || 'Account User'}</ThemedText>
            <ThemedText>{user?.email || 'No email available'}</ThemedText>
            <ThemedText>{user?.phone || 'No phone available'}</ThemedText>
          </>
        )}
      </Card>

      <Card>
        {MENU_ITEMS.map((item) => {
          const row = (
            <View style={styles.menuRow}>
              <View style={styles.menuLeft}>
                <Ionicons name={item.icon} size={17} color={tint} />
                <ThemedText>{item.label}</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </View>
          );

          if (item.href) {
            return (
              <Link key={item.label} href={item.href as any} asChild>
                <TouchableOpacity>{row}</TouchableOpacity>
              </Link>
            );
          }

          return (
            <TouchableOpacity key={item.label} style={styles.menuRow} onPress={() => {}}>
              <View style={styles.menuLeft}>
                <Ionicons name={item.icon} size={17} color={tint} />
                <ThemedText>{item.label}</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </TouchableOpacity>
          );
        })}
      </Card>

      <Button
        style={styles.logoutBtn}
        onPress={async () => {
          await storageRemoveItem('token');
          await storageRemoveItem('user');
          setCartUser(null);
          setUser(null);
          router.replace('/auth/signin');
        }}>
        Log Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  profileCard: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 18,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoutBtn: {
    marginTop: 2,
  },
});
