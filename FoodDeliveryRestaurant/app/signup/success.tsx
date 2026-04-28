import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { Colors } from '@/constants/theme'
import { useRouter } from 'expo-router'

export default function SignupSuccess(){
  const router = useRouter()
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.title}>Your application is under review</Text>
        <Text style={{ marginTop:12, color: Colors.light.textSecondary }}>We will notify you when your restaurant has been reviewed.</Text>
        <PrimaryButton title="Go to Login" onPress={()=>router.replace('/auth/login')} style={{ marginTop:20 }} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex:1, backgroundColor: Colors.light.background, justifyContent:'center', padding:16 },
  card: { backgroundColor: Colors.light.card, borderRadius:16, padding:24, alignItems:'center', shadowColor:'#000', shadowOpacity:0.06, shadowRadius:12, elevation:6 },
  title: { fontSize:20, fontWeight:'700' }
})
