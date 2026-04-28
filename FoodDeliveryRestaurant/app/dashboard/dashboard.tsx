import Card from '@/components/ui/Card'
import Header from '@/components/ui/Header'
import StatCard from '@/components/ui/StatCard'
import { Spacing, Typography, Colors } from '@/constants/theme'
import { ToastContext } from '@/context/ToastContext'
import { getDashboard } from '@/services/adminService'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { FlatList, StyleSheet, Text, View } from 'react-native'

export default function Dashboard() {
  const [stats, setStats] = useState({ todaysOrders: 0, pending: 0, completed: 0, revenue: 0 })
  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const toast = useContext(ToastContext)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      const token = await SecureStore.getItemAsync('token')
      const data = await getDashboard(token || undefined)
      setStats(data.stats || { todaysOrders: 0, pending: 0, completed: 0, revenue: 0 })
      setRecentOrders(data.recentOrders || [])
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to load dashboard'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.page}>
      <Header title="Good afternoon," subtitle="Restaurant Dashboard" />
      <View style={styles.container}>
        <View style={styles.grid}>
          <StatCard title="Today's Orders" value={stats.todaysOrders} icon="receipt" />
          <StatCard title="Pending" value={stats.pending} icon="time" />
          <StatCard title="Completed" value={stats.completed} icon="checkmark-done" />
          <StatCard title="Revenue" value={`₱${Number(stats.revenue || 0).toLocaleString()}`} icon="cash" />
        </View>

        <Text style={styles.sectionTitle}>Recent Orders</Text>
        {loading ? <Text>Loading...</Text> : null}
        <FlatList data={recentOrders} keyExtractor={i=>i.id} renderItem={({item})=> (
          <Card style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontWeight: '700' }}>#{item.id} • {item.name}</Text>
                <Text style={{ color: Colors.light.textSecondary, marginTop: 4 }}>₱{Number(item.total || 0).toLocaleString()}</Text>
              </View>
              <Text style={{ color: Colors.light.textSecondary }}>{item.status.toUpperCase()}</Text>
            </View>
          </Card>
        )} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background },
  container: { padding: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 } as any,
  sectionTitle: { ...Typography.section, marginBottom: 12 }
})
