import { Colors, Spacing, Typography } from '@/constants/theme'
import { AuthContext } from '@/context/AuthContext'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import React, { useContext } from 'react'
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

export default function Header({ title, subtitle, avatar, onPressAvatar, showLogout, onLogout, showBack, onBack }:{ title?: string; subtitle?: string; avatar?: string; onPressAvatar?: ()=>void; showLogout?: boolean; onLogout?: ()=>void; showBack?: boolean; onBack?: ()=>void }){
  const { signOut } = useContext(AuthContext)
  const router = useRouter()

  async function handleLogout() {
    try {
      if (onLogout) return onLogout()
      await signOut()
      router.replace('/auth/login')
    } catch (e) {
      // ignore
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.leftWrap}>
        {showBack ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (onBack) {
                onBack()
                return
              }
              if (router.canGoBack()) {
                router.back()
              } else {
                router.replace('/(tabs)/menu')
              }
            }}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.light.icon} />
          </TouchableOpacity>
        ) : null}
        <View>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      <View style={styles.right}>
        <TouchableOpacity style={styles.iconButton} onPress={()=>{}}>
          <Ionicons name="notifications-outline" size={20} color={Colors.light.icon} />
        </TouchableOpacity>
        {showLogout ? (
          <TouchableOpacity onPress={handleLogout} style={{ marginLeft: 12 }}>
            <Ionicons name="log-out-outline" size={20} color={Colors.light.icon} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={onPressAvatar} style={{ marginLeft: 12 }}>
          {avatar ? <Image source={{ uri: avatar }} style={styles.avatar} /> : <View style={styles.avatarPlaceholder} />}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md },
  leftWrap: { flexDirection: 'row', alignItems: 'center' },
  backButton: { marginRight: 10, padding: 6, borderRadius: 10 },
  title: { ...Typography.title, color: Colors.light.text },
  subtitle: { marginTop: 2, color: Colors.light.textSecondary, fontSize: 13 },
  right: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  avatarPlaceholder: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.light.border },
  iconButton: { padding: 8, borderRadius: 10 }
})
