import React, { useContext, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { SignupContext } from '@/context/SignupContext'
import { ToastContext } from '@/context/ToastContext'
import { AuthContext } from '@/context/AuthContext'
import { useRouter } from 'expo-router'
import StepHeader from '@/components/ui/StepHeader'
import { Colors } from '@/constants/theme'

const PHONE_PREFIX = '+63 | 9'

export default function SignupStep1() {
  const { account, setAccount, restaurant, setRestaurant, submit, updateStepData } = useContext(SignupContext)
  const toast = useContext(ToastContext)
  const { signIn } = useContext(AuthContext)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<any>({})

  const validateStep1 = () => {
    const nextErrors: any = {}
    if (!account.ownerName?.trim()) nextErrors.ownerName = 'Owner name is required'
    if (!restaurant.name?.trim()) nextErrors.restaurantName = 'Restaurant name is required'
    if (!account.email?.trim()) nextErrors.email = 'Email is required'
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(account.email)) nextErrors.email = 'Enter a valid email'
    if (!account.password?.trim()) nextErrors.password = 'Password is required'
    else if (account.password.length < 6) nextErrors.password = 'Password must be at least 6 characters'
    if (account.password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handlePhoneChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '')
    let tail = digitsOnly

    if (tail.startsWith('639')) {
      tail = tail.slice(3)
    } else if (tail.startsWith('63')) {
      tail = tail.slice(2)
    } else if (tail.startsWith('9')) {
      tail = tail.slice(1)
    }

    setAccount({...account, phone: `${PHONE_PREFIX}${tail.slice(0, 9)}`})
  }

  const handleNext = async () => {
    if (!validateStep1()) return
    updateStepData('account', account)
    updateStepData('restaurant', restaurant)
    router.push('/signup/step2-restaurant')
  }

  return (
    <View style={styles.page}>
      <StepHeader step={1} total={7} title="Account" />
      <View style={styles.card}>
        <InputField label="Owner name" value={account.ownerName} onChangeText={(v)=>setAccount({...account, ownerName: v})} placeholder="Owner name" error={errors.ownerName} />
        <InputField label="Restaurant name" value={restaurant.name} onChangeText={(v)=>setRestaurant({...restaurant, name: v})} placeholder="Restaurant name" error={errors.restaurantName} />
        <InputField label="Email" value={account.email} onChangeText={(v)=>setAccount({...account, email: v})} placeholder="email@restaurant.com" error={errors.email} />
        <InputField label="Phone" value={account.phone} onChangeText={handlePhoneChange} placeholder="Phone" />
        <InputField label="Password" value={account.password} onChangeText={(v)=>setAccount({...account, password: v})} placeholder="Password" secure error={errors.password} />
        <InputField label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm password" secure error={errors.confirmPassword} />
        <PrimaryButton title={loading ? 'Signing up...' : 'Next'} onPress={handleNext} />
        <TouchableOpacity style={{ marginTop: 10 }} onPress={()=>router.replace('/auth/login')}>
          <Text style={{ color: Colors.light.textSecondary, textAlign: 'center', marginTop: 8 }}>Back to login</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background, justifyContent: 'center', padding: 16 },
  card: { backgroundColor: Colors.light.card, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 3 },
})
