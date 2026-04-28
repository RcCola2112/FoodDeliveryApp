import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, Spacing, Typography } from '@/constants/theme'

export default function StepHeader({ step, total, title }: { step: number; total: number; title?: string }) {
  const pct = Math.round((step / total) * 100)
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.stepText}>Step {step} of {total}</Text>
        <Text style={styles.title}>{title || ''}</Text>
      </View>
      <View style={styles.barBackground}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.md, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  stepText: { color: Colors.light.secondary, fontWeight: '600' },
  title: { color: Colors.light.text, fontSize: Typography.section.fontSize },
  barBackground: { height: 8, backgroundColor: Colors.light.border, borderRadius: 8, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: Colors.light.primary }
})
