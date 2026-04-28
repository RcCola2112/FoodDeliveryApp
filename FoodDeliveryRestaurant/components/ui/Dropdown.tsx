import React, { useState } from 'react'
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native'
import { Colors, Spacing } from '@/constants/theme'

export default function Dropdown({ options, value, onChange, label }:{ options: Array<{label:string; value:string}>; value?: string; onChange: (v:string)=>void; label?: string }){
  const [open, setOpen] = useState(false)
  const selected = options.find(o=>o.value===value)
  return (
    <View style={{ marginBottom: Spacing.md }}>
      {label ? <Text style={{ marginBottom: 8, color: Colors.light.textSecondary }}>{label}</Text> : null}
      <TouchableOpacity onPress={()=>setOpen(true)} style={styles.box}>
        <Text style={{ color: selected ? Colors.light.text : Colors.light.textSecondary }}>{selected ? selected.label : 'Select'}</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide">
        <TouchableOpacity style={styles.modalBg} onPress={()=>setOpen(false)} />
        <View style={styles.modalCard}>
          <FlatList data={options} keyExtractor={i=>i.value} renderItem={({item})=> (
            <TouchableOpacity style={styles.option} onPress={()=>{ onChange(item.value); setOpen(false) }}>
              <Text>{item.label}</Text>
            </TouchableOpacity>
          )} />
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor:Colors.light.card, borderRadius:12, padding:12, borderWidth:1, borderColor:Colors.light.border },
  modalBg: { flex:1, backgroundColor:'rgba(0,0,0,0.4)' },
  modalCard: { position:'absolute', bottom:0, left:0, right:0, backgroundColor:Colors.light.card, maxHeight:'50%', borderTopLeftRadius:12, borderTopRightRadius:12 },
  option: { padding:16, borderBottomWidth:1, borderBottomColor:Colors.light.border }
})
