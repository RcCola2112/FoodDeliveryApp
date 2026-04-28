import Card from '@/components/ui/Card'
import Header from '@/components/ui/Header'
import StatusBadge from '@/components/ui/StatusBadge'
import { Spacing } from '@/constants/theme'
import { ToastContext } from '@/context/ToastContext'
import { getOrderDetails, getOrders, updateOrderStatus } from '@/services/adminService'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

export default function Orders() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loadingDetailsId, setLoadingDetailsId] = useState<string | null>(null)
  const [detailsById, setDetailsById] = useState<Record<string, any>>({})
  const toast = useContext(ToastContext)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      const token = await SecureStore.getItemAsync('token')
      const data = await getOrders(token || undefined)
      setItems(data.orders || [])
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to load orders'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  function getNextStatus(status: string): string | null {
    const current = String(status || '').toLowerCase()
    if (current === 'pending') return 'confirmed'
    if (current === 'confirmed') return 'preparing'
    if (current === 'preparing') return 'ready_for_pickup'
    return null
  }

  function getNextLabel(status: string): string | null {
    const next = getNextStatus(status)
    if (!next) return null
    if (next === 'confirmed') return 'Approve'
    if (next === 'ready_for_pickup') return 'Ready for Delivery'
    return 'Mark Preparing'
  }

  async function handleAdvance(item: any) {
    const next = getNextStatus(item.status)
    if (!next) return

    try {
      setUpdatingId(item.id)
      const token = await SecureStore.getItemAsync('token')
      await updateOrderStatus(item.id, next, token || undefined)
      setItems((prev) => prev.map((o) => (o.id === item.id ? { ...o, status: next } : o)))
      toast.show({ message: `Order moved to ${next.replace(/_/g, ' ')}`, type: 'success' })
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.message || 'Failed to update order status'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setUpdatingId(null)
    }
  }

  async function toggleDetails(orderId: string) {
    if (expandedId === orderId) {
      setExpandedId(null)
      return
    }

    setExpandedId(orderId)
    if (detailsById[orderId]) return

    try {
      setLoadingDetailsId(orderId)
      const token = await SecureStore.getItemAsync('token')
      const payload = await getOrderDetails(orderId, token || undefined)
      setDetailsById((prev) => ({ ...prev, [orderId]: payload }))
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.message || 'Unable to load order details'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setLoadingDetailsId(null)
    }
  }

  return (
    <View style={styles.page}>
      <Header title="Orders" subtitle="Manage recent orders" />
      <View style={styles.container}>
        {loading ? <Text style={{ marginBottom: 10 }}>Loading...</Text> : null}
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <TouchableOpacity activeOpacity={0.9} onPress={() => void toggleDetails(item.id)}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.customer}>#{item.id} • {item.name}</Text>
                    <Text style={styles.meta}>{item.time ? new Date(item.time).toLocaleString() : '-'}</Text>
                    <Text style={styles.expandHint}>{expandedId === item.id ? 'Hide details' : 'View details'}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <StatusBadge status={item.status as any} />
                    <Text style={styles.total}>₱{Number(item.total || 0).toLocaleString()}</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {expandedId === item.id ? (
                <View style={styles.detailsWrap}>
                  {loadingDetailsId === item.id ? (
                    <Text style={styles.meta}>Loading details...</Text>
                  ) : (
                    <>
                      <Text style={styles.detailsTitle}>Order Summary</Text>
                      <Text style={styles.meta}>Items: {Number(detailsById[item.id]?.summary?.item_count || 0)}</Text>
                      <Text style={styles.meta}>Subtotal: ₱{Number(detailsById[item.id]?.summary?.subtotal || 0).toFixed(2)}</Text>
                      <Text style={styles.meta}>Delivery Fee: ₱{Number(detailsById[item.id]?.summary?.delivery_fee || 0).toFixed(2)}</Text>
                      <Text style={styles.meta}>Total: ₱{Number(detailsById[item.id]?.summary?.total || item.total || 0).toFixed(2)}</Text>
                      {detailsById[item.id]?.order?.preparation_time_minutes ? (
                        <Text style={styles.meta}>Suggested prep time: {detailsById[item.id]?.order?.preparation_time_minutes} mins</Text>
                      ) : null}
                      <Text style={[styles.detailsTitle, { marginTop: 10 }]}>Customer / Delivery</Text>
                      <Text style={styles.meta}>{detailsById[item.id]?.order?.customer_name || item.name}</Text>
                      <Text style={styles.meta}>{detailsById[item.id]?.order?.delivery_address || 'Address unavailable'}</Text>
                      <Text style={[styles.detailsTitle, { marginTop: 10 }]}>Items</Text>
                      {(detailsById[item.id]?.items || []).length ? (
                        (detailsById[item.id]?.items || []).map((line: any) => (
                          <Text key={line.id} style={styles.meta}>
                            {Number(line.quantity || 0)}x {line.name || line.name_snapshot || 'Item'} - ₱{(Number(line.total_price_cents || 0) / 100).toFixed(2)}
                          </Text>
                        ))
                      ) : (
                        <Text style={styles.meta}>No item breakdown available</Text>
                      )}
                    </>
                  )}
                </View>
              ) : null}

              {getNextStatus(item.status) ? (
                <TouchableOpacity style={styles.actionBtn} onPress={() => void handleAdvance(item)} disabled={updatingId === item.id}>
                  <Text style={styles.actionBtnText}>{updatingId === item.id ? 'Updating...' : getNextLabel(item.status)}</Text>
                </TouchableOpacity>
              ) : null}
            </Card>
          )}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4F6F8' },
  container: { padding: Spacing.md },
  card: { marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  customer: { fontWeight: '700' },
  meta: { color: '#6B6B6B', marginTop: 6 },
  total: { marginTop: 8, fontWeight: '700' },
  expandHint: { color: '#6B6B6B', marginTop: 6, fontSize: 12 },
  detailsWrap: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E6E8EA' },
  detailsTitle: { fontWeight: '700', marginBottom: 4 },
  actionBtn: { marginTop: 12, backgroundColor: '#0F766E', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  actionBtnText: { color: '#fff', fontWeight: '700' },
  separator: { height: 8 },
})
