import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { AuthContext } from '@/context/AuthContext'
import { ToastContext } from '@/context/ToastContext'
import { login } from '@/services/authService'
import { useRouter } from 'expo-router'
import React, { useContext, useState } from 'react'
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Colors } from '@/constants/theme'

export default function Login() {
  const { signIn } = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      toast.show({ message: 'Email and password are required', type: 'error' })
      return
    }

    try {
      setLoading(true)
      const res = await login(email.trim(), password)
      
      // Validate role - only merchants can access FoodDeliveryRestaurant
      const expectedRoleId = 'd8bc1499-229c-11f1-843f-942d22244e1b'
      if (res?.user?.role_id !== expectedRoleId) {
        toast.show({ message: 'This email is not registered as a merchant', type: 'error' })
        setLoading(false)
        return
      }
      
      await signIn(res.token, res.user)
      router.replace('/(tabs)/dashboard')
    } catch (e: any) {
      const errorCode = e?.response?.data?.code
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Login failed'
      
      // Show signup prompt if no restaurant found
      if (errorCode === 'RESTAURANT_NOT_FOUND') {
        Alert.alert(
          'No Restaurant Found',
          msg,
          [
            { text: 'No', onPress: () => {} },
            { text: 'Yes', onPress: () => router.push('/signup/step1-account') }
          ]
        )
      } else if (errorCode === 'WRONG_APP_FOR_ROLE') {
        toast.show({ message: 'This account is not a restaurant account.', type: 'error' })
      } else {
        toast.show({ message: msg, type: 'error' })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.page}>
      <View style={styles.top}><Image source={require('../../assets/images/Foondo_Logo.png')} style={styles.logo} /></View>
      <View style={styles.card}>
        <InputField label="Email" value={email} onChangeText={setEmail} placeholder="email@restaurant.com" />
        <InputField label="Password" value={password} onChangeText={setPassword} placeholder="Password" secure />
        <PrimaryButton title={loading ? 'Logging in...' : 'Login'} onPress={handleLogin} />
        <TouchableOpacity style={{ marginTop: 10 }} onPress={()=>router.push('/signup/step1-account')}>
          <Text style={{ color: Colors.light.textSecondary, textAlign: 'center', marginTop: 8 }}>Sign up</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.forgot} onPress={()=>{}}>
        <Text style={{ color: Colors.light.textSecondary }}>Forgot Password?</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background, justifyContent: 'center', padding: 16 },
  top: { alignItems: 'center', marginBottom: 20 },
  logo: { width: 100, height: 100, resizeMode: 'contain' },
  card: { backgroundColor: Colors.light.card, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 3 },
  forgot: { alignItems: 'center', marginTop: 12 }
})
