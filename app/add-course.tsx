import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput, Button, StyleSheet, Alert, ScrollView, View, useColorScheme as useRNColorScheme } from 'react-native';
import { Colors } from '@/constants/theme';

export default function AddCourseScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!session) {
      Alert.alert('Erreur', 'Vous devez être connecté pour ajouter une matière.');
      return;
    }
    if (!title) {
      Alert.alert('Erreur', 'Le titre de la matière est obligatoire.');
      return;
    }

    try {
      setLoading(true);

      // 1. Insert into courses table
      const { data: newCourse, error: courseError } = await supabase
        .from('courses')
        .insert({ title, description })
        .select()
        .single();

      if (courseError) throw courseError;
      if (!newCourse) throw new Error('La création de la matière a échoué.');

      // 2. Insert into user_courses table
      const { error: userCourseError } = await supabase
        .from('user_courses')
        .insert({ user_id: session.user.id, course_id: newCourse.id });

      if (userCourseError) throw userCourseError;

      Alert.alert('Succès', 'La matière a été ajoutée.');
      router.back();

    } catch (error: any) {
      console.error('Error adding course:', error);
      Alert.alert('Erreur', error.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Ajouter une matière</ThemedText>
      <View style={styles.card}>
        <ThemedText style={styles.label}>Titre de la matière</ThemedText>
        <TextInput
          placeholder="Titre de la matière (ex: Mathématiques)"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          placeholderTextColor={Colors[colorScheme].icon}
        />
        <ThemedText style={styles.label}>Description (optionnel)</ThemedText>
        <TextInput
          placeholder="Description (optionnel)"
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.textArea]}
          multiline
          placeholderTextColor={Colors[colorScheme].icon}
        />
        <Button title={loading ? 'Enregistrement...' : 'Enregistrer'} onPress={handleSave} disabled={loading} color={Colors[colorScheme].tint} />
        <View style={{ marginTop: 10 }}>
          <Button title="Annuler" onPress={() => router.back()} color={Colors[colorScheme].icon} />
        </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors[colorScheme].background,
    paddingTop: 50,
  },
  title: {
    marginBottom: 20,
    paddingHorizontal: 16,
    color: Colors[colorScheme].text,
  },
  card: {
    backgroundColor: Colors[colorScheme].card,
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  label: {
    fontSize: 16,
    color: Colors[colorScheme].text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: Colors[colorScheme].background,
    color: Colors[colorScheme].text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
});
