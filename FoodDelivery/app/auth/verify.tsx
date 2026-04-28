import React, { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/themed-text';
import { verifyEmail } from '@/services/food-api';

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams?.() ?? {};
  const router = useRouter();
  const [email] = useState(() => String(params?.email || ''));
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    if (!email || !code) {
      Alert.alert('Missing', 'Please enter the verification code');
      return;
    }
    try {
      setLoading(true);
      await verifyEmail({ email, code });
      Alert.alert('Verified', 'Your email is verified. You can now sign in.', [
        { text: 'OK', onPress: () => router.replace('/auth/signin') },
      ]);
    } catch (err) {
      Alert.alert('Verification failed', err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <ThemedText type="title">Verify Email</ThemedText>
        <ThemedText>Enter the 6-digit code sent to {email || 'your email'}.</ThemedText>

        <TextInput value={code} onChangeText={setCode} placeholder="123456" style={styles.input} keyboardType="number-pad" />

        <Button onPress={handleVerify} style={styles.button}>
          {loading ? 'Verifying...' : 'Verify'}
        </Button>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 16 },
  card: { gap: 12 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10 },
  button: { marginTop: 8 },
});
