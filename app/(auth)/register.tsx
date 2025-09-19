import { useState } from 'react';
import { View, TextInput, Alert, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { Colors, Fonts } from '@/constants/theme';
import { Feather } from '@expo/vector-icons';
import { useToast } from '@/context/ToastContext';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState('');
  const [level, setLevel] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  async function signUpWithEmail() {
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name: fullName, major, level } },
    });
    if (error) {
      Alert.alert("Erreur lors de l'inscription", error.message);
      showToast('Erreur lors de l\'inscription', 'error');
    } else if (!data.session) {
      Alert.alert('Inscription réussie', 'Veuillez vérifier votre boîte de réception pour valider votre email.');
      showToast('Vérifiez votre email pour valider votre compte', 'info');
    } else {
      showToast('Inscription réussie !', 'success');
    }
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.logoContainer}>
          <Feather name="user-plus" size={50} color={Colors.light.tint} />
        </View>

        <ThemedText type="title" style={styles.header}>Créer un compte</ThemedText>

        <View style={styles.card}>
          <TextInput placeholder="Nom complet" value={fullName} onChangeText={setFullName} style={styles.input} placeholderTextColor="#999" />
          <TextInput placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} placeholderTextColor="#999" />
          <TextInput placeholder="Mot de passe (6+ caractères)" value={password} onChangeText={setPassword} secureTextEntry style={styles.input} placeholderTextColor="#999" />
          <TextInput placeholder="Majeure (ex: Génie Logiciel)" value={major} onChangeText={setMajor} style={styles.input} placeholderTextColor="#999" />
          <TextInput placeholder="Niveau (ex: L3)" value={level} onChangeText={setLevel} style={styles.input} placeholderTextColor="#999" />
          
          <TouchableOpacity style={styles.button} onPress={signUpWithEmail} disabled={loading}>
            <ThemedText style={styles.buttonText}>{loading ? 'Création...' : "S'inscrire"}</ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.dividerContainer}>
          <View style={styles.divider} />
          <ThemedText style={styles.dividerText}>Ou</ThemedText>
          <View style={styles.divider} />
        </View>

        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push('/login')}>
          <ThemedText style={styles.secondaryButtonText}>J'ai déjà un compte</ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1, backgroundColor: '#EFEFEF' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingVertical: 40 },
  logoContainer: { alignItems: 'center', marginBottom: 20 },
  header: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 20, color: Colors.light.tint, fontFamily: Fonts.rounded },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 24, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  input: { height: 52, backgroundColor: 'white', borderWidth: 1, borderColor: '#EAEAEA', borderRadius: 10, paddingHorizontal: 15, marginBottom: 16, fontSize: 16 },
  button: { backgroundColor: Colors.light.tint, paddingVertical: 16, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  divider: { flex: 1, height: 1, backgroundColor: '#ccc' },
  dividerText: { marginHorizontal: 10, color: '#888' },
  secondaryButton: { backgroundColor: 'transparent', paddingVertical: 16, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.light.tint },
  secondaryButtonText: { color: Colors.light.tint, fontWeight: 'bold', fontSize: 16 },
});