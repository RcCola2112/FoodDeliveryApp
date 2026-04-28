import { Colors } from '@/constants/theme'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

export default function StatusBadge({ status }:{ status: string }){
  const normalized = String(status || '').toLowerCase()
  const color =
    normalized === 'pending'
      ? Colors.light.warning
      : normalized === 'confirmed' || normalized === 'approved'
      ? Colors.light.primary
      : normalized === 'preparing'
      ? '#F59E0B'
      : normalized === 'ready_for_pickup'
      ? '#10B981'
      : normalized === 'assigned' || normalized === 'picked_up' || normalized === 'delivered' || normalized === 'completed'
      ? Colors.light.success
      : normalized === 'rejected' || normalized === 'cancelled'
      ? Colors.light.error
      : Colors.light.primary

  const label = normalized === 'confirmed' ? 'approved' : normalized
  return (
    <View style={[styles.badge, { backgroundColor: color }]}> 
      <Text style={styles.text}>{label.replace(/_/g, ' ').toUpperCase()}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, minWidth: 80, alignItems: 'center' },
  text: { color: Colors.light.card, fontWeight: '700', fontSize: 12 }
})
