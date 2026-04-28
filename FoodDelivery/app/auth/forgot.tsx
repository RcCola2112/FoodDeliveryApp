import React, { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/themed-text';
import { requestPasswordReset } from '@/services/food-api';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRequest() {
    if (!email) {
      Alert.alert('Missing', 'Please enter your email');
      return;
    }

    try {
      setLoading(true);
      await requestPasswordReset({ email });
      Alert.alert('Requested', 'If that email exists we sent a reset token (check email or server log).', [
        { text: 'OK', onPress: () => router.replace('/auth/signin') },
      ]);
    } catch (err) {
      Alert.alert('Request failed', String(err) || 'Unable to request password reset');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <ThemedText type="title">Forgot Password</ThemedText>
        <ThemedText>Enter the email for your account. We'll send a reset token.</ThemedText>

        <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} keyboardType="email-address" />

        <Button onPress={handleRequest} style={styles.button}>
          {loading ? 'Sending...' : 'Send Reset Token'}
        </Button>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 16 },
  card: { gap: 12 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10, marginTop: 8 },
  button: { marginTop: 12 },
});
