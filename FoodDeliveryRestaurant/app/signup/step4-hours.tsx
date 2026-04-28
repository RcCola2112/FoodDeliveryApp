import React, { useContext, useState } from 'react'
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Colors } from '@/constants/theme'
import InputField from '@/components/ui/InputField'
import PrimaryButton from '@/components/ui/PrimaryButton'
import StepHeader from '@/components/ui/StepHeader'
import { SignupContext } from '@/context/SignupContext'
import { useRouter } from 'expo-router'

const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']

export default function SignupStep4(){
  const { hours, setHours, updateStepData } = useContext(SignupContext)
  const router = useRouter()
  const [local, setLocal] = useState(hours)

  const toggleDay = (d:string) => {
    const days = new Set(local.days)
    if (days.has(d)) days.delete(d)
    else days.add(d)
    setLocal({...local, days: Array.from(days)})
  }

  const saveNext = () => {
    setHours(local)
    updateStepData('hours', local)
    router.push('/signup/step5-delivery')
  }

  return (
    <View style={styles.page}>
      <StepHeader step={4} total={7} title="Operating Hours" />
      <View style={styles.card}>
        <Text style={{ marginBottom:8 }}>Select days</Text>
        <View style={{ flexDirection:'row', flexWrap:'wrap', marginBottom:12 }}>
          {DAYS.map(d=> (
            <TouchableOpacity key={d} onPress={()=>toggleDay(d)} style={{ padding:8, margin:4, borderRadius:8, backgroundColor: local.days.includes(d) ? Colors.light.warning : Colors.light.card, borderWidth:1, borderColor:Colors.light.border }}>
              <Text>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <InputField label="Opening time" value={local.opening} onChangeText={(v)=>setLocal({...local, opening: v})} placeholder="08:00" />
        <InputField label="Closing time" value={local.closing} onChangeText={(v)=>setLocal({...local, closing: v})} placeholder="21:00" />

        <Text style={{ marginTop: 8, marginBottom: 8 }}>Breaks (optional)</Text>
        <InputField label="Break start" value={local.breaks[0]?.start || ''} onChangeText={(v)=>setLocal({...local, breaks:[{ start: v, end: local.breaks[0]?.end }]})} placeholder="13:00" />
        <InputField label="Break end" value={local.breaks[0]?.end || ''} onChangeText={(v)=>setLocal({...local, breaks:[{ start: local.breaks[0]?.start, end: v }]})} placeholder="14:00" />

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
  card: { backgroundColor:Colors.light.card, borderRadius:12, padding:16, shadowColor:'#000', shadowOpacity:0.06, shadowRadius:6, elevation:3 }
})
