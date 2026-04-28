import { ToastContext } from '@/context/ToastContext'
import { addMenuItem } from '@/services/menuService'
import Header from '@/components/ui/Header'
import * as ImagePicker from 'expo-image-picker'
import { Stack, useRouter } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import React, { useContext, useState } from 'react'
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { Colors } from '@/constants/theme'

export default function AddFood() {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [images, setImages] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const toast = useContext(ToastContext)

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: 6,
    })
    if (!res.canceled) setImages(res.assets || [])
  }

  async function submit() {
    if (!name.trim() || !price.trim()) { toast.show({ message: 'Name and price required', type: 'error' }); return }
    try {
      setLoading(true)
      const form = new FormData()
      form.append('name', name)
      form.append('price', price)
      images.forEach((img, idx) => {
        const uri = img?.uri
        if (!uri) return
        const filename = uri.split('/').pop() || `menu-${Date.now()}-${idx}.jpg`
        const match = filename.match(/\.([0-9a-z]+)$/i)
        const type = match ? `image/${match[1]}` : (img?.mimeType || 'image/jpeg')
        // @ts-ignore
        form.append('images[]', { uri, name: filename, type })
      })
      const token = await SecureStore.getItemAsync('token')
      await addMenuItem(form, token || undefined)
      toast.show({ message: 'Added', type: 'success' })
      router.replace('/(tabs)/menu')
    } catch (e) {
      toast.show({ message: 'Add failed', type: 'error' })
    } finally { setLoading(false) }
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ headerShown: false }} />
      <Header title="Menu" subtitle="Add food item" showBack />
      <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Add Food Item</Text>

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
          {images.length > 0 ? (
            <View style={styles.previewRow}>
              {images.slice(0, 4).map((img, index) => (
                <Image key={`${img.uri}-${index}`} source={{ uri: img.uri }} style={styles.previewImage} />
              ))}
            </View>
          ) : (
            <Text style={styles.imagePlaceholder}>No images selected</Text>
          )}
          <Text style={styles.imageCta}>{images.length > 0 ? `Selected ${images.length} image(s) - tap to change` : 'Select images'}</Text>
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
  previewRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  previewImage: { width: 64, height: 64, borderRadius: 8 },
  imagePlaceholder: { color: Colors.light.textSecondary },
  imageCta: { fontWeight: '700', color: Colors.light.primary },
  saveButton: { marginTop: 12, borderRadius: 8, paddingVertical: 12, alignItems: 'center', backgroundColor: Colors.light.primary },
  saveButtonDisabled: { backgroundColor: Colors.light.textSecondary },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
})
