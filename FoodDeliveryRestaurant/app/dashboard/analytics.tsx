import { ToastContext } from '@/context/ToastContext'
import { getAnalytics } from '@/services/adminService'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { FlatList, StyleSheet, Text, View } from 'react-native'

import Card from '@/components/ui/Card'
import Header from '@/components/ui/Header'
import { Colors } from '@/constants/theme'

export default function Analytics() {
  const [weeklySales, setWeeklySales] = useState<any[]>([])
  const [topItems, setTopItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const toast = useContext(ToastContext)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      const token = await SecureStore.getItemAsync('token')
      const data = await getAnalytics(token || undefined)
      setWeeklySales(data.weeklySales || [])
      setTopItems(data.topItems || [])
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to load analytics'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.light.background }}>
      <Header title="Analytics" />
      <View style={{ padding: 12 }}>
        <Card style={{ marginBottom: 12 }}>
          <Text style={{ fontWeight: '700' }}>Weekly Sales</Text>
          {loading ? <Text style={{ color: Colors.light.textSecondary, marginTop: 8 }}>Loading...</Text> : null}
          <FlatList
            data={weeklySales}
            keyExtractor={(item) => String(item.date)}
            renderItem={({ item }) => (
              <Text style={{ color: Colors.light.textSecondary, marginTop: 8 }}>
                {String(item.date)}: {item.orders} orders, ₱{Number(item.revenue || 0).toLocaleString()}
              </Text>
            )}
          />
        </Card>
        <Card>
          <Text style={{ fontWeight: '700' }}>Top Selling Items</Text>
          <FlatList
            data={topItems}
            keyExtractor={(item, idx) => `${item.name}-${idx}`}
            renderItem={({ item }) => (
              <Text style={{ color: Colors.light.textSecondary, marginTop: 8 }}>
                {item.name}: {item.sold} sold, ₱{Number(item.revenue || 0).toLocaleString()}
              </Text>
            )}
          />
        </Card>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({ container: { flex: 1 } })
