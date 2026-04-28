import React, { createContext, ReactNode, useCallback, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

type Toast = { message: string; type?: 'success' | 'error' }

export const ToastContext = createContext({ show: (t: Toast) => {} })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const [visible] = useState(new Animated.Value(0))

  const show = useCallback((t: Toast) => {
    setToast(t)
    Animated.timing(visible, { toValue: 1, duration: 200, useNativeDriver: true }).start()
    const duration = t.type === 'error' ? 5000 : 3000
    setTimeout(() => {
      Animated.timing(visible, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setToast(null))
    }, duration)
  }, [visible])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? (
        <Animated.View style={[styles.container, { opacity: visible }] } pointerEvents="none">
          <View style={[styles.toast, toast.type === 'error' ? styles.error : styles.success]}>
            <Text style={styles.text}>{toast.message}</Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center' },
  toast: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, minWidth: 120 },
  text: { color: '#111' },
  success: { backgroundColor: '#FFCC00' },
  error: { backgroundColor: '#f87171' },
})
