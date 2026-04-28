import { Colors, Spacing } from '@/constants/theme'
import { Ionicons } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Card from './Card'

export default function StatCard({ title, value, icon }:{ title:string; value:string|number; icon?:string }){
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <View style={styles.iconWrap}><Ionicons name={icon || 'bar-chart'} size={18} color={Colors.light.secondary} /></View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, width: '48%' },
  top: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
     title: { color: Colors.light.textSecondary, fontSize: 13 },
  value: { fontSize: 20, fontWeight: '700', marginTop: 8, color: Colors.light.text }
})
