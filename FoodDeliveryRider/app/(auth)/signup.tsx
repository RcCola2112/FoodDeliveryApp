import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import PrimaryButton from '../../components/PrimaryButton';
import { api } from '../../services/api';
import { setSession } from '../../services/session';
import colors from '../../theme/colors';

const PHONE_PREFIX = '+63 | 9';

export default function SignupScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(PHONE_PREFIX);
  const [profilePicture, setProfilePicture] = useState('');
  const [localImage, setLocalImage] = useState<string | null>(null);
  const [vehicleType, setVehicleType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handlePhoneChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    let tail = digitsOnly;

    if (tail.startsWith('639')) {
      tail = tail.slice(3);
    } else if (tail.startsWith('63')) {
      tail = tail.slice(2);
    } else if (tail.startsWith('9')) {
      tail = tail.slice(1);
    }

    setPhone(`${PHONE_PREFIX}${tail.slice(0, 9)}`);
  };

  const handleSignup = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    const phoneTail = phone.replace(PHONE_PREFIX, '');
    const normalizedPhone = `+639${phoneTail}`;

    if (!name.trim() || !normalizedEmail || !password || !phoneTail) {
      Alert.alert('Missing details', 'Enter your name, email, phone, and password.');
      return;
    }

    if (!normalizedEmail.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    if (phoneTail.length !== 9) {
      Alert.alert('Invalid phone', 'Phone must be in the format +63 | 9XXXXXXXXX.');
      return;
    }

    try {
      setSubmitting(true);
      const session = await api.signup(
        name.trim(),
        normalizedEmail,
        normalizedPhone,
        password,
        profilePicture || null,
        vehicleType ? { type: vehicleType } : null
      );
      await setSession(session);
      router.replace('/(tabs)/home');
    } catch (error) {
      Alert.alert('Signup failed', error instanceof Error ? error.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const pickImageAndUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Permission to access photos is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const selectedUri = result.assets[0].uri;
      setLocalImage(selectedUri);
      setUploadingImage(true);
      const uploadedUrl = await api.uploadProfile(selectedUri);
      setProfilePicture(uploadedUrl);
      setUploadingImage(false);
    } catch (err) {
      setUploadingImage(false);
      Alert.alert('Upload failed', err instanceof Error ? err.message : 'Unable to upload image');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.logo}>
        <Text style={{ color: colors.primaryOrange, fontWeight: '800', fontSize: 18 }}>RIDER</Text>
      </View>

      <Text style={styles.title}>Create Account</Text>
      <TextInput placeholder="Full Name" placeholderTextColor={colors.textSecondary} value={name} onChangeText={setName} style={styles.input} />
      <TextInput placeholder="Email" placeholderTextColor={colors.textSecondary} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
      <TextInput
        placeholder="Phone"
        placeholderTextColor={colors.textSecondary}
        value={phone}
        onChangeText={handlePhoneChange}
        keyboardType="phone-pad"
        style={styles.input}
      />
      <TextInput placeholder="Password" placeholderTextColor={colors.textSecondary} secureTextEntry value={password} onChangeText={setPassword} style={styles.input} />
      <TextInput placeholder="Vehicle type (motorcycle, car)" placeholderTextColor={colors.textSecondary} value={vehicleType} onChangeText={setVehicleType} style={styles.input} />

      <TouchableOpacity style={[styles.input, { justifyContent: 'center', flexDirection: 'row', alignItems: 'center' }]} onPress={() => void pickImageAndUpload()}>
        {localImage ? (
          <Image source={{ uri: localImage }} style={{ width: 48, height: 48, marginRight: 12, borderRadius: 6 }} />
        ) : null}
        <Text style={{ color: colors.textSecondary }}>{uploadingImage ? 'Uploading...' : profilePicture ? 'Profile image selected' : 'Pick profile picture (optional)'}</Text>
      </TouchableOpacity>

      <PrimaryButton label="Create account" onPress={() => void handleSignup()} loading={submitting} />

      <TouchableOpacity style={styles.linkRow} onPress={() => router.replace('/(auth)/login')}>
        <Text style={styles.linkText}>Already have an account? <Text style={{ color: colors.primaryOrange }}>Login</Text></Text>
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
