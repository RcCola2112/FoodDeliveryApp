import React, { useContext, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Colors } from '@/constants/theme'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import StepHeader from '@/components/ui/StepHeader'
import { SignupContext } from '@/context/SignupContext'
import { useRouter } from 'expo-router'

export default function SignupStep5(){
  const { delivery, setDelivery, updateStepData } = useContext(SignupContext)
  const [local, setLocal] = useState(delivery)
  const router = useRouter()

  const saveNext = () => {
    setDelivery(local)
    updateStepData('delivery', local)
    router.push('/signup/step6-documents')
  }

  return (
    <View style={styles.page}>
      <StepHeader step={5} total={7} title="Delivery Settings" />
      <View style={styles.card}>
        <Text style={{ marginBottom:8 }}>Delivery mode</Text>
        <View style={{ flexDirection:'row', marginBottom:12 }}>
          {['platform','restaurant','both'].map(m=> (
            <TouchableOpacity key={m} onPress={()=>setLocal({...local, delivery_mode: m})} style={{ padding:10, marginRight:8, borderRadius:8, backgroundColor: local.delivery_mode===m ? Colors.light.warning : Colors.light.card, borderWidth:1, borderColor:Colors.light.border }}>
              <Text>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <InputField label="Preparation time (minutes)" value={local.preparation_time_minutes ? String(local.preparation_time_minutes) : ''} onChangeText={(v)=>setLocal({...local, preparation_time_minutes: parseInt(v) || null})} placeholder="e.g. 20" />
        <InputField label="Delivery fee" value={local.delivery_fee_cents ? String(local.delivery_fee_cents) : ''} onChangeText={(v)=>setLocal({...local, delivery_fee_cents: parseInt(v) || null})} placeholder="in cents e.g. 500" />
        <InputField label="Minimum order" value={local.minimum_order_cents ? String(local.minimum_order_cents) : ''} onChangeText={(v)=>setLocal({...local, minimum_order_cents: parseInt(v) || null})} placeholder="in cents e.g. 1000" />

        <PrimaryButton title="Next" onPress={saveNext} />
        <TouchableOpacity style={{ marginTop:10 }} onPress={()=>router.back()}>
          <Text style={{ color: '#777', textAlign:'center', marginTop:8 }}>Back</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex:1, backgroundColor:Colors.light.background, padding:16 },
  card: { backgroundColor:Colors.light.card, borderRadius:12, padding:16, shadowColor:'#000', shadowOpacity:0.06, shadowRadius:6, elevation:3 },
})
