import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TextInput, View, TouchableOpacity } from 'react-native';

import { signupUser } from '@/services/food-api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';

export default function SignUpScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function createAccount() {
    if (!name || !email || !password) return;

    // Basic email format validation
    function isValidEmail(e: string) {
      // RFC 5322 simplified regex — good for common validation
      const re = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;
      return re.test(e.trim());
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      const res: any = await signupUser({ name: name.trim(), email: normalizedEmail, password });
      if (res?.needVerification) {
        Alert.alert('Check your email', 'A verification code was sent. Enter it to continue.');
        router.replace(`/auth/verify?email=${encodeURIComponent(normalizedEmail)}`);
        return;
      }
      router.replace('/auth/signin');
    } catch (err) {
        let msg = 'Unable to create account. Check backend and try again.';
        try {
          const m = err?.message || String(err);
          // API errors are returned as e.g. "409 {\"error\":\"Email already exists\"}"
          const jsonPart = m.replace(/^\d+\s*/, '').trim();
          if (jsonPart.startsWith('{')) {
            const obj = JSON.parse(jsonPart);
            if (obj?.error) msg = obj.error;
          } else if (/409/.test(m)) {
            msg = 'Email already exists';
          } else if (m.length) {
            msg = m;
          }
        } catch (_e) {
          // fallback to generic message
        }

        const buttons: any[] = [{ text: 'OK' }];
        if (msg.toLowerCase().includes('exists') || msg.toLowerCase().includes('already')) {
          buttons.unshift({ text: 'Sign In', onPress: () => router.replace('/auth/signin') });
        }

        Alert.alert('Sign up failed', msg, buttons);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <Card style={styles.card}>
        <ThemedText type="title">Create Account</ThemedText>
        <ThemedText>Set up your account to continue ordering.</ThemedText>

        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={16} color="#6B7280" />
          <TextInput value={name} onChangeText={setName} placeholder="Full Name" style={styles.input} />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="mail-outline" size={16} color="#6B7280" />
          <TextInput value={email} onChangeText={setEmail} placeholder="Email" style={styles.input} />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={16} color="#6B7280" />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry={!showPass}
            style={styles.input}
          />
          <TouchableOpacity onPress={() => setShowPass((s) => !s)} accessibilityLabel="Toggle password visibility">
            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <Button onPress={createAccount} style={styles.submitBtn}>
          {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : 'Sign Up'}
        </Button>

        <View style={styles.footerRow}>
          <ThemedText>Already have an account?</ThemedText>
          <Link href="/auth/signin" style={styles.signinLink}>
            Sign In
          </Link>
        </View>
      </Card>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.medium,
  },
  card: {
    gap: Spacing.small,
  },
  inputWrap: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  submitBtn: {
    marginTop: 4,
  },
  footerRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  signinLink: {
    color: '#FF6A00',
    fontWeight: '600',
  },
});
