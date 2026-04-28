import React, { useContext, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { SignupContext } from '@/context/SignupContext'
import { ToastContext } from '@/context/ToastContext'
import { useRouter } from 'expo-router'
import StepHeader from '@/components/ui/StepHeader'
import { Colors } from '@/constants/theme'
import Dropdown from '@/components/ui/Dropdown'
import ImageUploader from '@/components/ui/ImageUploader'

export default function SignupStep2() {
  const { restaurant, setRestaurant, updateStepData } = useContext(SignupContext)
  const toast = useContext(ToastContext)
  const router = useRouter()
  const [errors, setErrors] = useState<any>({})

  const validate = () => {
    const next: any = {}
    if (!restaurant.name?.trim()) next.name = 'Restaurant name is required'
    if (!restaurant.cuisine?.trim()) next.cuisine = 'Cuisine is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  return (
    <View style={styles.page}>
      <StepHeader step={2} total={7} title="Restaurant Info" />
      <View style={styles.card}>
        <InputField label="Restaurant name" value={restaurant.name} onChangeText={(v)=>{ setRestaurant({...restaurant, name: v}); updateStepData('restaurant',{ name: v }) }} placeholder="Restaurant name" error={errors.name} />
        <Dropdown label="Cuisine" options={[{label:'Filipino',value:'Filipino'},{label:'Sushi',value:'Sushi'},{label:'Pizza',value:'Pizza'},{label:'Other',value:'Other'}]} value={restaurant.cuisine} onChange={(v)=>{ setRestaurant({...restaurant, cuisine: v}); updateStepData('restaurant',{ cuisine: v }) }} />
        <InputField label="Short description" value={restaurant.description} onChangeText={(v)=>{ setRestaurant({...restaurant, description: v}); updateStepData('restaurant',{ description: v }) }} placeholder="A short description" />

        <ImageUploader label="Upload logo" value={restaurant.logo} onChange={(f)=>{ setRestaurant({...restaurant, logo: f}); updateStepData('restaurant',{ logo: f }) }} />
        <ImageUploader label="Upload cover image" value={restaurant.cover} onChange={(f)=>{ setRestaurant({...restaurant, cover: f}); updateStepData('restaurant',{ cover: f }) }} />

        <PrimaryButton title="Next" onPress={()=>{ if (validate()) router.push('/signup/step3-address') }} />
        <TouchableOpacity style={{ marginTop: 10 }} onPress={()=>router.back()}>
          <Text style={{ color: '#777', textAlign: 'center', marginTop: 8 }}>Back</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.light.background, justifyContent: 'center', padding: 16 },
  card: { backgroundColor: Colors.light.card, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 3 },
})
