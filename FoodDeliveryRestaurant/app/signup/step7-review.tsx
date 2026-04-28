import React, { useContext, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native'
import StepHeader from '@/components/ui/StepHeader'
import { Colors } from '@/constants/theme'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { SignupContext } from '@/context/SignupContext'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function SignupStep7(){
  const { account, restaurant, address, hours, delivery, documents, submitSignup, loading } = useContext(SignupContext)
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [submitting, setSubmitting] = useState(false)

  const doSubmit = async () => {
    try {
      setSubmitting(true)
      await submitSignup()
      setSubmitting(false)
      router.replace('/signup/success')
    } catch (e:any) {
      setSubmitting(false)
      // show toast if available
    }
  }

  return (
    <ScrollView
      style={{ flex:1, backgroundColor:Colors.light.background }}
      contentContainerStyle={{ padding:16, paddingBottom: insets.bottom + 120 }}
    >
      <StepHeader step={7} total={7} title="Review & Submit" />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Text>Name: {account.ownerName}</Text>
        <Text>Email: {account.email}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step1-account')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Restaurant</Text>
        <Text>Name: {restaurant.name}</Text>
        <Text>Cuisine: {restaurant.cuisine}</Text>
        <Text>Description: {restaurant.description}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step2-restaurant')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Address</Text>
        <Text>{address.street}, {address.barangay}</Text>
        <Text>{address.city}, {address.province} {address.zip}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step3-address')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Hours</Text>
        <Text>Days: {hours.days.join(', ')}</Text>
        <Text>Open: {hours.opening} - {hours.closing}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step4-hours')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Delivery</Text>
        <Text>Mode: {delivery.delivery_mode}</Text>
        <Text>Prep: {delivery.preparation_time_minutes}</Text>
        <Text>Fee: {delivery.delivery_fee_cents}</Text>
        <Text>Min: {delivery.minimum_order_cents}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step5-delivery')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Documents</Text>
        <Text>Business permit: {documents.businessPermit ? 'Yes' : 'No'}</Text>
        <Text>Government ID: {documents.govId ? 'Yes' : 'No'}</Text>
        <Text>Sanitary permit: {documents.sanitaryPermit ? 'Yes' : 'No'}</Text>
        <TouchableOpacity onPress={()=>router.push('/signup/step6-documents')}><Text style={styles.edit}>Edit</Text></TouchableOpacity>
      </View>

      <PrimaryButton
        title={submitting || loading ? 'Submitting...' : 'Submit Application'}
        onPress={submitting || loading ? undefined : doSubmit}
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor:Colors.light.card, borderRadius:12, padding:16, marginBottom:12, shadowColor:'#000', shadowOpacity:0.06, shadowRadius:6, elevation:3 },
  sectionTitle: { fontWeight:'700', marginBottom:8 },
  edit: { color: Colors.light.warning, marginTop:8 }
})
