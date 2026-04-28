import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { api } from '../../services/api';
import { setSession } from '../../services/session';
import colors from '../../theme/colors';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAutoCreateAccount = async (normalizedEmail: string, pass: string) => {
    try {
      setSubmitting(true);
      const derivedName = normalizedEmail.split('@')[0] || 'Rider';
      const seed = normalizedEmail
        .split('')
        .reduce((sum, ch) => (sum + ch.charCodeAt(0)) % 1000000000, 0)
        .toString()
        .padStart(9, '0');
      const derivedPhone = `+639${seed}`;
      const session = await api.signup(derivedName, normalizedEmail, derivedPhone, pass);

      const expectedRoleId = 'd8bd7b4d-229c-11f1-843f-942d22244e1b';
      if (session?.roleId !== expectedRoleId) {
        Alert.alert('Access Denied', 'Account created but role is not rider. Please contact admin.');
        return;
      }

      await setSession(session);
      router.replace('/(tabs)/home');
    } catch (createError) {
      Alert.alert(
        'Unable to create account',
        createError instanceof Error ? createError.message : 'Could not auto-create rider account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    if (!normalizedEmail.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    try {
      setSubmitting(true);
      const session = await api.login(normalizedEmail, password);

      // Validate role - only riders can access FoodDeliveryRider
      const expectedRoleId = 'd8bd7b4d-229c-11f1-843f-942d22244e1b';
      if (session?.roleId !== expectedRoleId) {
        Alert.alert('Rider Only', 'This account is not a rider account.');
        setSubmitting(false);
        return;
      }
      
      await setSession(session);
      router.replace('/(tabs)/home');
    } catch (error) {
      const errorCode = (error as any)?.response?.data?.code;
      const message = (error as any)?.response?.data?.error || (error as any)?.response?.data?.message || (error instanceof Error ? error.message : 'Unable to log in.');
      
      if (errorCode === 'WRONG_APP_FOR_ROLE') {
        Alert.alert('Wrong Account', 'Please use the correct app for your account type.');
      } else if (message.includes('Invalid credentials') || message.toLowerCase().includes('no account') || message.toLowerCase().includes('not found')) {
        Alert.alert(
          'Account not found',
          message.includes('Invalid credentials') ? 'Invalid email or password. Create a rider account?' : message,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Create Account',
              onPress: () => {
                void handleAutoCreateAccount(normalizedEmail, password);
              },
            },
          ]
        );
      } else {
        Alert.alert('Login failed', message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.logo}>
        <Text style={{ color: colors.primaryOrange, fontWeight: '800', fontSize: 18 }}>RIDER</Text>
      </View>
      <Text style={styles.title}>Rider Login</Text>
      <TextInput placeholder="Email" placeholderTextColor={colors.textSecondary} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
      <TextInput placeholder="Password" placeholderTextColor={colors.textSecondary} secureTextEntry value={password} onChangeText={setPassword} style={styles.input} />
      <PrimaryButton label="Login" onPress={() => void handleLogin()} loading={submitting} />
      <TouchableOpacity style={styles.linkRow} onPress={() => router.push('/(auth)/signup')}>
        <Text style={styles.linkText}>Do not have an account? <Text style={{ color: colors.primaryOrange }}>Sign up</Text></Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', padding: 24, justifyContent: 'center' },
  logo: { width: 120, height: 120, marginBottom: 16, borderRadius: 24, backgroundColor: colors.darkNavy, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.textPrimary, fontSize: 22, marginBottom: 16, fontWeight: '600' },
  input: { width: '100%', backgroundColor: colors.cardBackground, color: colors.textPrimary, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 8, marginBottom: 12 },
  linkRow: { marginTop: 12 },
  linkText: { color: colors.textSecondary },
});
