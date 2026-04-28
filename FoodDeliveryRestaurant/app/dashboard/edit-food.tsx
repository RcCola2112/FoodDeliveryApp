import { ToastContext } from '@/context/ToastContext'
import { getMenu, updateMenuItem } from '@/services/menuService'
import Header from '@/components/ui/Header'
import * as ImagePicker from 'expo-image-picker'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useEffect, useState } from 'react'
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { Colors } from '@/constants/theme'

export default function EditFood() {
  const params = useLocalSearchParams()
  const id = params.id as string
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [newImage, setNewImage] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const toast = useContext(ToastContext)

  useEffect(() => { load() }, [])

  async function load() {
    try {
      const token = await SecureStore.getItemAsync('token')
      const data = await getMenu(token || undefined)
      const found = (data.items || data).find((i:any)=>i.id==id)
      if (found) {
        setName(found.name)
        setPrice(String(found.price))
        setImageUrl(found.image || null)
        setNewImage(null)
      }
    } catch (e) { toast.show({ message: 'Load failed', type: 'error' }) }
  }

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
    if (!res.canceled) setNewImage(res.assets[0])
  }

  async function submit() {
    if (!name.trim() || !price.trim()) { toast.show({ message: 'Name and price required', type: 'error' }); return }
    try {
      setLoading(true)
      const form = new FormData()
      form.append('name', name)
      form.append('price', price)
      // Only upload when user selected a new local image.
      if (newImage?.uri && (newImage.uri.startsWith('file://') || newImage.uri.startsWith('content://'))) {
        const uri = newImage.uri
        const filename = uri.split('/').pop()
        const match = (filename || '').match(/\.([0-9a-z]+)$/i)
        const type = match ? `image/${match[1]}` : 'image'
        // @ts-ignore
        form.append('image', { uri, name: filename, type })
      }
      const token = await SecureStore.getItemAsync('token')
      await updateMenuItem(id, form, token || undefined)
      toast.show({ message: 'Updated', type: 'success' })
      router.replace('/(tabs)/menu')
    } catch (e: any) {
      const status = e?.response?.status
      const payload = e?.response?.data
      const raw = typeof payload === 'string' ? payload : null
      const objectDump = payload && typeof payload === 'object' ? JSON.stringify(payload) : null
      const serverError = payload?.error || payload?.message || payload?.details || null
      const fallback = e?.message || 'Update failed'

      // Include status/details so production 500s show the real backend reason to the user.
      const composed = [
        status ? `HTTP ${status}` : null,
        serverError || raw || objectDump || fallback,
      ].filter(Boolean).join(': ')
      const msg = composed.length > 220 ? `${composed.slice(0, 220)}...` : composed

      toast.show({ message: msg, type: 'error' })
    } finally { setLoading(false) }
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ headerShown: false }} />
      <Header title="Menu" subtitle="Edit food item" showBack />
      <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Edit Food Item</Text>

        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Chicken Burger"
          placeholderTextColor={Colors.light.textSecondary}
        />

        <Text style={styles.label}>Price</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
          placeholder="e.g. 199"
          placeholderTextColor={Colors.light.textSecondary}
        />

        <TouchableOpacity onPress={pickImage} style={styles.imagePicker}>
          {(newImage?.uri || imageUrl) ? <Image source={{ uri: newImage?.uri || imageUrl || undefined }} style={styles.previewImage} /> : <Text style={styles.imagePlaceholder}>No image selected</Text>}
          <Text style={styles.imageCta}>{(newImage?.uri || imageUrl) ? 'Change image' : 'Select image'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={submit}
          disabled={loading}
          style={[styles.saveButton, loading ? styles.saveButtonDisabled : null]}
        >
          <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>
    </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background },
  container: { flex: 1, padding: 12 },
  card: { borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, padding: 14, backgroundColor: Colors.light.card },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 14, color: Colors.light.text },
  label: { fontSize: 14, marginBottom: 6, fontWeight: '600', color: Colors.light.text },
  input: { borderWidth: 1, borderColor: Colors.light.border, color: Colors.light.text, backgroundColor: Colors.light.background, padding: 10, marginBottom: 12, borderRadius: 8 },
  imagePicker: { marginVertical: 8, alignItems: 'center', justifyContent: 'center', padding: 10, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 8, backgroundColor: Colors.light.background },
  previewImage: { width: 110, height: 110, borderRadius: 8, marginBottom: 8 },
  imagePlaceholder: { color: Colors.light.textSecondary },
  imageCta: { fontWeight: '700', color: Colors.light.primary },
  saveButton: { marginTop: 12, borderRadius: 8, paddingVertical: 12, alignItems: 'center', backgroundColor: Colors.light.primary },
  saveButtonDisabled: { backgroundColor: Colors.light.textSecondary },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
})
