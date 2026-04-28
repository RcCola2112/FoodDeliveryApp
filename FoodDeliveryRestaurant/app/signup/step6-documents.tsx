import React, { useContext } from 'react'
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Colors } from '@/constants/theme'
import StepHeader from '@/components/ui/StepHeader'
import ImageUploader from '@/components/ui/ImageUploader'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { SignupContext } from '@/context/SignupContext'
import { useRouter } from 'expo-router'

export default function SignupStep6(){
  const { documents, setDocuments, updateStepData } = useContext(SignupContext)
  const router = useRouter()

  return (
    <View style={styles.page}>
      <StepHeader step={6} total={7} title="Documents" />
      <View style={styles.card}>
        <ImageUploader label="Business permit" value={documents.businessPermit} onChange={(f)=>{ setDocuments({...documents, businessPermit: f}); updateStepData('documents',{ businessPermit: f }) }} />
        <ImageUploader label="Government ID" value={documents.govId} onChange={(f)=>{ setDocuments({...documents, govId: f}); updateStepData('documents',{ govId: f }) }} />
        <ImageUploader label="Sanitary permit" value={documents.sanitaryPermit} onChange={(f)=>{ setDocuments({...documents, sanitaryPermit: f}); updateStepData('documents',{ sanitaryPermit: f }) }} />

        <PrimaryButton title="Next" onPress={()=>router.push('/signup/step7-review')} />
        <TouchableOpacity style={{ marginTop:10 }} onPress={()=>router.back()}>
          <Text style={{ color:'#777', textAlign:'center', marginTop:8 }}>Back</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex:1, backgroundColor:Colors.light.background, padding:16 },
  card: { backgroundColor:Colors.light.card, borderRadius:12, padding:16, shadowColor:'#000', shadowOpacity:0.06, shadowRadius:6, elevation:3 }
})
