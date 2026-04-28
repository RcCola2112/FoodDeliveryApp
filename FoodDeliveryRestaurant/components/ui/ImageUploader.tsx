import React, { useState } from 'react'
import { View, Image, TouchableOpacity, Text, StyleSheet } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Colors, Spacing } from '@/constants/theme'

export default function ImageUploader({ value, onChange, label }:{ value?: any; onChange: (f:any)=>void; label?: string }){
  const [loading, setLoading] = useState(false)

  const pick = async () => {
    try {
      setLoading(true)
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) return

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      })

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0]
        const uri = asset.uri
        const file = {
          uri,
          name: asset.fileName || uri.split('/').pop() || `upload-${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        }
        onChange(file)
      }
    } catch (e) {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity onPress={pick} style={styles.uploader} activeOpacity={0.8}>
        {value?.uri ? <Image source={{ uri: value.uri }} style={styles.preview} /> : <Text style={styles.placeholder}>Tap to select</Text>}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.md },
  label: { marginBottom: 8, color: Colors.light.secondary },
  uploader: { height: 120, borderRadius: 12, backgroundColor: Colors.light.card, borderWidth:1, borderColor:Colors.light.border, alignItems:'center', justifyContent:'center', overflow:'hidden' },
  preview: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { color: Colors.light.textSecondary }
})
