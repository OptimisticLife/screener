import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AuthContext';
import { api } from '../services/api';
import { COLORS } from '../theme/tokens';

export function AuthScreen({ navigation }) {
  const { login, verifyEmail } = useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'verify'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim().toLowerCase(), password);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      } else if (mode === 'register') {
        await api.register({
          displayName: displayName.trim(),
          email: email.trim().toLowerCase(),
          password,
          confirmPassword
        });
        setMode('verify');
      } else {
        await verifyEmail(email.trim().toLowerCase(), code.trim());
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>
            {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Check your email'}
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'login'
              ? 'Sign in to access your BreezyTrade desk'
              : mode === 'register'
              ? 'Join BreezyTrade to track your watchlist & portfolio'
              : `Enter the 6-digit code sent to ${email}`}
          </Text>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {mode === 'register' && (
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Display name"
              placeholderTextColor={COLORS.inkMuted}
              style={styles.input}
            />
          )}

          {mode !== 'verify' ? (
            <>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Your email (Google or Outlook)"
                placeholderTextColor={COLORS.inkMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={COLORS.inkMuted}
                secureTextEntry
                style={styles.input}
              />
              {mode === 'register' && (
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm password"
                  placeholderTextColor={COLORS.inkMuted}
                  secureTextEntry
                  style={styles.input}
                />
              )}
            </>
          ) : (
            <TextInput
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              placeholderTextColor={COLORS.inkMuted}
              keyboardType="number-pad"
              maxLength={6}
              style={[styles.input, styles.codeInput]}
            />
          )}

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={loading}>
            <Text style={styles.primaryBtnText}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in'
                : mode === 'register'
                ? 'Continue'
                : 'Verify & Complete'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setError('');
              setMode(mode === 'login' ? 'register' : 'login');
            }}
            style={styles.switchBtn}
          >
            <Text style={styles.switchText}>
              {mode === 'login' ? 'First time here? Sign up' : 'Already have an account? Sign in'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14
  },
  title: { fontSize: 22, color: COLORS.ink, textAlign: 'center' },
  subtitle: { fontSize: 13.5, color: COLORS.inkSecondary, textAlign: 'center', marginBottom: 6 },
  errorBox: { backgroundColor: COLORS.bearSoft, padding: 12, borderRadius: 12 },
  errorText: { fontSize: 12.5, color: COLORS.bear },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.surface
  },
  codeInput: { textAlign: 'center', fontSize: 22, letterSpacing: 6, backgroundColor: COLORS.softBg },
  primaryBtn: {
    marginTop: 4,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14.5 },
  switchBtn: { paddingTop: 6, alignItems: 'center' },
  switchText: { fontSize: 13, color: COLORS.inkSecondary }
});
