import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';

export default function EditProfileScreen() {
  const { session } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState('');
  const [level, setLevel] = useState('');
  const [university, setUniversity] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!session) return;
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (error) throw error;
        if (data) {
          setFullName(data.full_name || '');
          setMajor(data.major || '');
          setLevel(data.level || '');
          setUniversity(data.university || '');
          setAcademicYear(data.academic_year || '');
        }
      } catch (error: any) {
        Alert.alert('Erreur', error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [session]);

  const handleUpdate = async () => {
    if (!session) return;

    try {
      setLoading(true);
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName, major, level, university, academic_year: academicYear })
        .eq('id', session.user.id);

      if (error) throw error;

      Alert.alert('Succès', 'Votre profil a été mis à jour.');
      router.back();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Modifier le profil</ThemedText>
      
      <ThemedText style={styles.label}>Nom complet</ThemedText>
      <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />

      <ThemedText style={styles.label}>Majeure</ThemedText>
      <TextInput value={major} onChangeText={setMajor} style={styles.input} />

      <ThemedText style={styles.label}>Niveau</ThemedText>
      <TextInput value={level} onChangeText={setLevel} style={styles.input} />

      <ThemedText style={styles.label}>Université</ThemedText>
      <TextInput value={university} onChangeText={setUniversity} style={styles.input} />

      <ThemedText style={styles.label}>Année académique</ThemedText>
      <TextInput value={academicYear} onChangeText={setAcademicYear} style={styles.input} />

      <Button title={loading ? 'Enregistrement...' : 'Enregistrer'} onPress={handleUpdate} disabled={loading} />
      <Button title="Annuler" onPress={() => router.back()} color="gray" />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 50 },
  title: { marginBottom: 20 },
  label: { marginBottom: 5, marginLeft: 2, color: 'gray' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 5, marginBottom: 15, backgroundColor: 'white' },
});
