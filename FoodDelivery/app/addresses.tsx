import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { DeliveryAddress, ensureInitialized, forceRefreshAddresses, getAddresses, getDefaultAddressId, removeAddress, setDefaultAddress } from '@/lib/address';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function AddressesScreen() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(() => getAddresses());
  const [defaultId, setDefaultId] = useState(() => getDefaultAddressId());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tint = useThemeColor({}, 'tint');
  const border = useThemeColor({}, 'border');

  const refresh = useCallback(() => {
    setAddresses([...getAddresses()]);
    setDefaultId(getDefaultAddressId());
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await forceRefreshAddresses();
      refresh();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load addresses';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        setLoading(true);
        setError(null);
        try {
          await forceRefreshAddresses();
          if (mounted) refresh();
        } catch (err) {
          if (mounted) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load addresses';
            setError(errorMsg);
          }
        } finally {
          if (mounted) setLoading(false);
        }
      })();

      return () => {
        mounted = false;
      };
    }, [refresh])
  );

  function handleSetDefault(addressId: string) {
    setDefaultAddress(addressId);
    refresh();
  }

  function handleAddAddress() {
    router.push('/create-address');
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.headerContainer}>
        <View style={{ flex: 1 }}>
          <ThemedText type="title">Addresses</ThemedText>
          <ThemedText>Choose your default delivery address</ThemedText>
        </View>
        <TouchableOpacity 
          onPress={handleRefresh} 
          disabled={loading}
          style={styles.refreshButton}
        >
          {loading ? (
            <ActivityIndicator size="small" color={tint} />
          ) : (
            <Ionicons name="refresh-outline" size={20} color={tint} />
          )}
        </TouchableOpacity>
        <Button variant="primary" onPress={handleAddAddress}>Add Address</Button>
      </View>

      {loading && addresses.length === 0 && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tint} />
          <ThemedText style={styles.loadingText}>Loading addresses...</ThemedText>
        </View>
      )}

      {error && (
        <Card style={[styles.errorCard, { borderColor: '#EF4444' }]}>
          <ThemedText style={styles.errorText}>Error: {error}</ThemedText>
          <Button variant="primary" onPress={handleRefresh} style={styles.retryButton}>
            Retry
          </Button>
        </Card>
      )}

      {!loading && addresses.length === 0 && !error && (
        <View style={styles.emptyContainer}>
          <Ionicons name="location-outline" size={48} color={border} />
          <ThemedText type="title">No Addresses</ThemedText>
          <ThemedText style={styles.emptyText}>
            Add a delivery address to get started
          </ThemedText>
        </View>
      )}

      {addresses.map((address) => {
        const isDefault = defaultId === address.id;
        return (
          <TouchableOpacity key={address.id} onPress={() => handleSetDefault(address.id)} activeOpacity={0.8}>
            <Card style={[styles.addressCard, { borderColor: isDefault ? tint : border }]}>
              <View style={styles.addressTopRow}>
                <View style={styles.labelRow}>
                  <Ionicons name="location-outline" size={16} color={isDefault ? tint : '#6B7280'} />
                  <ThemedText type="defaultSemiBold">{address.label}</ThemedText>
                </View>
                {isDefault ? (
                  <View style={[styles.defaultChip, { backgroundColor: tint }]}>
                    <ThemedText style={styles.defaultChipText}>Default</ThemedText>
                  </View>
                ) : null}
              </View>

              <ThemedText style={styles.detailsText}>{address.details}</ThemedText>

              <View style={styles.footerRow}>
                <Ionicons
                  name={isDefault ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isDefault ? tint : '#6B7280'}
                />
                <ThemedText style={styles.footerText}>
                  {isDefault ? 'Current default address' : 'Tap to set as default'}
                </ThemedText>
              </View>
              <View style={styles.editRow}>
                <TouchableOpacity onPress={() => router.push(`/create-address?id=${address.id}`)} style={styles.iconButton}>
                  <Ionicons name="create-outline" size={18} color={tint} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    // confirm delete
                    const confirmed = async () => {
                      try {
                        await removeAddress(address.id);
                        refresh();
                      } catch (error) {
                        const message = error instanceof Error ? error.message : 'Failed to delete address. Please try again.';
                        Alert.alert('Error', message);
                      }
                    };

                    // use Alert.confirm style
                    // require Alert locally to avoid import reorder
                    // eslint-disable-next-line @typescript-eslint/no-var-requires
                    const { Alert } = require('react-native');
                    Alert.alert('Delete address', 'Are you sure you want to delete this address?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => void confirmed() },
                    ]);
                  }}
                  style={styles.iconButton}
                >
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </Card>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.medium,
    paddingBottom: Spacing.large,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    marginBottom: Spacing.medium,
  },
  addressCard: {
    borderWidth: 1,
    borderRadius: Radii.default,
  },
  addressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailsText: {
    marginTop: 8,
  },
  defaultChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  defaultChipText: {
    color: '#1F2937',
    fontWeight: '600',
    fontSize: 12,
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    opacity: 0.8,
  },
  editRow: {
    marginTop: 8,
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconButton: {
    padding: 6,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.large,
    gap: Spacing.small,
  },
  loadingText: {
    fontSize: 14,
    opacity: 0.7,
  },
  errorCard: {
    borderWidth: 1,
    padding: Spacing.medium,
    gap: Spacing.small,
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
  },
  retryButton: {
    marginTop: Spacing.small,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.large * 2,
    gap: Spacing.medium,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.7,
  },
});
