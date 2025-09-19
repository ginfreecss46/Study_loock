import { useState } from 'react';
import { View, TextInput, Alert, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Fonts } from '@/constants/theme';
import { Feather } from '@expo/vector-icons';
import { useToast } from '@/context/ToastContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  async function signInWithEmail() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      Alert.alert('Erreur de connexion', error.message);
      showToast('Erreur de connexion', 'error');
    } else {
      showToast('Connexion réussie !', 'success');
    }
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
      <ThemedView style={styles.container}>
        <View style={styles.logoContainer}>
          <Feather name="book-open" size={60} color={Colors.light.tint} />
        </View>

        <ThemedText type="title" style={styles.header}>Study Loock</ThemedText>
        <ThemedText style={styles.subtitle}>Ravi de vous revoir !</ThemedText>

        <View style={styles.card}>
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
            placeholderTextColor="#999"
          />
          <TextInput
            placeholder="Mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.button} onPress={signInWithEmail} disabled={loading}>
            <ThemedText style={styles.buttonText}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.dividerContainer}>
          <View style={styles.divider} />
          <ThemedText style={styles.dividerText}>Ou</ThemedText>
          <View style={styles.divider} />
        </View>

        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push('/register')}>
          <ThemedText style={styles.secondaryButtonText}>Créer un compte</ThemedText>
        </TouchableOpacity>

      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#EFEFEF' },
  logoContainer: { alignItems: 'center', marginBottom: 20 },
  header: { fontSize: 36, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: Colors.light.tint, fontFamily: Fonts.rounded },
  subtitle: { textAlign: 'center', marginBottom: 30, fontSize: 16, color: Colors.light.icon },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  input: { height: 50, backgroundColor: '#f5f5f5', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 15, marginBottom: 16, fontSize: 16 },
  button: { backgroundColor: Colors.light.tint, paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 30 },
  divider: { flex: 1, height: 1, backgroundColor: '#ccc' },
  dividerText: { marginHorizontal: 10, color: '#888' },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.tint,
  },
  secondaryButtonText: {
    color: Colors.light.tint,
    fontWeight: 'bold', fontSize: 16,
  },
});
