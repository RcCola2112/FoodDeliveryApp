import { Colors, Typography } from '@/constants/theme';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons'

export default function InputField({ label, value, onChangeText, placeholder, secure, error }:
  { label?: string; value: string; onChangeText: (t:string)=>void; placeholder?: string; secure?: boolean; error?: string | null }) {
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  return (
    <View style={{ marginBottom: 8 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputContainer, focused && styles.inputFocused, error ? styles.inputError : null]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.light.textSecondary}
          secureTextEntry={secure && !visible}
          style={styles.input}
          onFocus={()=>setFocused(true)}
          onBlur={()=>setFocused(false)}
        />
        {secure ? (
          <TouchableOpacity onPress={()=>setVisible(v=>!v)} style={styles.iconButton} accessibilityLabel={visible ? 'Hide password' : 'Show password'}>
            <Ionicons name={visible ? 'eye-off' : 'eye'} size={18} color={Colors.light.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, color: Colors.light.textSecondary, fontSize: Typography.small.fontSize },
  inputContainer: { borderWidth: 1, borderColor: Colors.light.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: Colors.light.card, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, fontSize: Typography.body.fontSize, padding: 0 },
  inputFocused: { borderColor: Colors.light.primary },
  inputError: { borderColor: Colors.light.error },
  iconButton: { marginLeft: 8, padding: 4 },
  error: { color: Colors.light.error, marginTop: 6 }
})

