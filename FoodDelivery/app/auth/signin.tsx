import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { loginUser } from '@/services/food-api';
import { getApiBaseUrl } from '@/services/api';
import { getItem as storageGetItem, setItem as storageSetItem } from '@/services/storage';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { setCartUser } from '@/lib/cart';

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const border = useThemeColor({}, 'border');

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const token = await storageGetItem('token');
        const rawUser = await storageGetItem('user');
        if (mounted && token && rawUser) {
          const parsed = JSON.parse(rawUser) as { id?: string };
          setCartUser(parsed?.id || null);
          router.replace('/');
          return;
        }
      } catch {
        // If session restore fails, stay on sign-in screen.
      } finally {
        if (mounted) setRestoring(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function signIn() {
    if (!email || !password) return;

    try {
      setLoading(true);
      const normalizedEmail = email.trim().toLowerCase();
      const res = await loginUser({ email: normalizedEmail, password });
      
      // Validate role - only customers can access FoodDelivery app
      const expectedRoleId = 'd8bcdac8-229c-11f1-843f-942d22244e1b';
      if (res?.user?.role_id !== expectedRoleId) {
        Alert.alert('Wrong Account', 'This account is not a customer account. Please use a different email.');
        setLoading(false);
        return;
      }
      
      // persist token and user for later screens
      if (res?.token) {
        await storageSetItem('token', res.token);
      }
      if (res?.user) {
        await storageSetItem('user', JSON.stringify(res.user));
        setCartUser(res.user.id || null);
      }
      router.replace('/');
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Invalid credentials or backend is unreachable.';
      const errorCode = err?.response?.data?.code;

      if (errorCode === 'WRONG_APP_FOR_ROLE') {
        Alert.alert('Wrong Account', 'Please use the correct app for your account type.');
      } else if (String(errMsg).toLowerCase().includes('invalid credentials')) {
        Alert.alert(
          'Sign in failed',
          `Invalid credentials.\n\nUse the same email/password used at sign-up, or reset your password.`,
          [
            { text: 'Forgot Password', onPress: () => router.push('/auth/forgot') },
            { text: 'Sign Up', onPress: () => router.push('/auth/signup') },
            { text: 'OK', style: 'cancel' },
          ],
        );
      } else {
        Alert.alert('Sign in failed', String(errMsg));
      }
    } finally {
      setLoading(false);
    }
  }

  if (restoring) {
    return (
      <ThemedView style={styles.container}>
        <Card style={styles.authCard}>
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color="#FF6A00" />
            <ThemedText style={styles.loadingText}>Restoring session...</ThemedText>
          </View>
        </Card>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Card style={styles.authCard}>
        <View style={styles.logoTop}>
          <Image source={require('../../assets/images/Foondo_Logo.png')} style={styles.logo} />
          <ThemedText style={styles.brand}>Foondo</ThemedText>
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="mail-outline" size={16} color="#6B7280" />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#6B7280"
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={[styles.inputWrap, { borderColor: border }]}>
          <Ionicons name="lock-closed-outline" size={16} color="#6B7280" />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#6B7280"
            style={styles.input}
            secureTextEntry={!showPass}
          />
          <TouchableOpacity onPress={() => setShowPass((s) => !s)} accessibilityLabel="Toggle password visibility">
            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.forgotRow}>
          <Link href="/auth/forgot" style={styles.forgotLink}>
            Forgot password?
          </Link>
        </View>

        <Button onPress={signIn} style={styles.loginBtn}>
          {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : 'Login'}
        </Button>

        <View style={styles.footerRow}>
          <ThemedText>Don&apos;t have an account?</ThemedText>
          <Link href="/auth/signup" style={styles.signupLink}>
            Sign Up
          </Link>
        </View>

        <View style={styles.socialRow}>
          <TouchableOpacity style={styles.socialBtn}>
            <Ionicons name="logo-google" size={16} color="#EA4335" />
            <ThemedText>Google</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity style={styles.socialBtn}>
            <Ionicons name="logo-facebook" size={16} color="#1877F2" />
            <ThemedText>Facebook</ThemedText>
          </TouchableOpacity>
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
  authCard: {
    borderRadius: 18,
    paddingVertical: 0,
    overflow: 'hidden',
  },
  logoTop: {
    backgroundColor: '#0D2B45',
    alignItems: 'center',
    paddingVertical: 20,
    marginHorizontal: -Spacing.medium,
    marginTop: -Spacing.medium,
    marginBottom: Spacing.medium,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginBottom: 8,
  },
  brand: {
    color: '#FF6A00',
    fontSize: 28,
    fontWeight: '700',
  },
  inputWrap: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    paddingHorizontal: 10,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  loginBtn: {
    marginTop: 4,
  },
  footerRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  signupLink: {
    color: '#FF6A00',
    fontWeight: '600',
  },
  socialRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: 6,
    marginBottom: 6,
  },
  forgotLink: {
    color: '#FF6A00',
    fontWeight: '600',
  },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.large,
    gap: Spacing.small,
  },
  loadingText: {
    color: '#6B7280',
  },
});
