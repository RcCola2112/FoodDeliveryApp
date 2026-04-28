import { ToastContext } from '@/context/ToastContext'
import { deleteMenuItem, getMenu } from '@/services/menuService'
import { useRouter } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { Alert, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Colors } from '@/constants/theme'
import Card from '@/components/ui/Card'
import Header from '@/components/ui/Header'

export default function Menu() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const toast = useContext(ToastContext)

  async function load() {
    try {
      setLoading(true)
      const token = await SecureStore.getItemAsync('token')
      console.debug('Loading menu, token=', token)
      const data = await getMenu(token || undefined)
      setItems(data.items || data)
    } catch (e) {
      console.error('getMenu error:', e)
      // prefer server message when available
      // @ts-ignore
      const msg = e?.response?.data?.message || e?.message || 'Failed to load menu'
      toast.show({ message: msg, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function onAdd() { router.push('/dashboard/add-food') }

  function onEdit(id: string) { router.push({ pathname: '/dashboard/edit-food', params: { id } }) }

  function onDelete(id: string) {
    Alert.alert('Delete', 'Delete this item?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          const token = await SecureStore.getItemAsync('token')
          await deleteMenuItem(id, token || undefined)
          toast.show({ message: 'Item deleted', type: 'success' })
          load()
        } catch (e: any) {
          const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Delete failed'
          toast.show({ message: msg, type: 'error' })
        }
      } }
    ])
  }

  const renderItem = ({ item }: any) => (
    <Card style={styles.card}>
      <View style={styles.row}>
        {item.image ? <Image source={{ uri: item.image }} style={styles.image} /> : <View style={styles.imagePlaceholder}><Text style={styles.imagePlaceholderText}>No image</Text></View>}
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.price}>₱{Number(item.price || 0).toLocaleString()}</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => onEdit(item.id)} style={styles.actionBtn}><Text style={styles.actionBtnText}>Edit</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(item.id)} style={[styles.actionBtn, styles.deleteBtn]}><Text style={styles.deleteBtnText}>Delete</Text></TouchableOpacity>
        </View>
      </View>
    </Card>
  )

  return (
    <View style={styles.page}>
      <Header title="Menu" subtitle="Manage your food items" />
      <View style={styles.container}>
        <TouchableOpacity onPress={onAdd} style={styles.addButton}>
          <Text style={styles.addButtonText}>+ Add Food</Text>
        </TouchableOpacity>
        {loading ? <Text style={styles.loadingText}>Loading...</Text> : (
          <FlatList
            data={items}
            keyExtractor={(i:any)=>i.id?.toString()}
            renderItem={renderItem}
            style={styles.list}
            ListEmptyComponent={<Text style={styles.emptyText}>No menu items yet.</Text>}
          />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background },
  container: { flex: 1, padding: 12 },
  addButton: { backgroundColor: Colors.light.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  loadingText: { marginTop: 12, color: Colors.light.textSecondary },
  list: { marginTop: 12 },
  emptyText: { marginTop: 12, color: Colors.light.textSecondary, textAlign: 'center' },
  card: { marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  image: { width: 64, height: 64, borderRadius: 8, marginRight: 12, backgroundColor: Colors.light.border },
  imagePlaceholder: { width: 64, height: 64, borderRadius: 8, marginRight: 12, backgroundColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
  imagePlaceholderText: { color: Colors.light.textSecondary, fontSize: 11 },
  info: { flex: 1 },
  name: { fontWeight: '700', color: Colors.light.text },
  price: { color: Colors.light.textSecondary, marginTop: 4 },
  actions: { width: 80, alignItems: 'flex-end' },
  actionBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  actionBtnText: { color: Colors.light.text },
  deleteBtn: { marginTop: 8 },
  deleteBtnText: { color: Colors.light.error, fontWeight: '600' }
})
