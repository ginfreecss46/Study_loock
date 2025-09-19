import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, View, ScrollView, useColorScheme as useRNColorScheme } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Colors } from '@/constants/theme';

export default function AddPostScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserCourses = async () => {
      if (!session) return;
      const { data, error } = await supabase
        .from('user_courses')
        .select('courses(*)')
        .eq('user_id', session.user.id);

      if (data) {
        const userCourses = data.map(item => item.courses).filter((c): c is Course => c !== null);
        setCourses(userCourses);
      }
    };
    fetchUserCourses();
  }, [session]);

  const handleSave = async () => {
    if (!session) return Alert.alert('Erreur', 'Vous devez être connecté pour publier un message.');
    if (!title) return Alert.alert('Erreur', 'Le titre du message est obligatoire.');
    if (!content.trim()) return Alert.alert('Erreur', 'Le contenu du message ne peut pas être vide.');

    try {
      setLoading(true);
      const { error } = await supabase.from('forum_posts').insert({
        title,
        content,
        course_id: selectedCourse,
        user_id: session.user.id,
      });

      if (error) throw error;

      Alert.alert('Succès', 'Votre message a été publié.');
      router.back();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Nouveau message</ThemedText>
      <View style={styles.card}>
        <ThemedText style={styles.label}>Titre</ThemedText>
        <TextInput
          placeholder="Sujet de votre message"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          placeholderTextColor={Colors[colorScheme].icon}
        />

        <ThemedText style={styles.label}>Contenu</ThemedText>
        <TextInput
          placeholder="Posez votre question en détail ici..."
          value={content}
          onChangeText={setContent}
          style={[styles.input, styles.textArea]}
          multiline
          placeholderTextColor={Colors[colorScheme].icon}
        />

        <ThemedText style={styles.label}>Matière (optionnel)</ThemedText>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedCourse}
            onValueChange={(itemValue) => setSelectedCourse(itemValue)}
            dropdownIconColor={Colors[colorScheme].icon} // For Android
            style={{ color: Colors[colorScheme].text }} // For iOS
          >
            <Picker.Item label="Aucune matière spécifique" value={undefined} />
            {courses.map(course => <Picker.Item key={course.id} label={course.title || 'Sans titre'} value={course.id} />)}
          </Picker>
        </View>

        <View style={styles.buttonContainer}>
          <Button title={loading ? 'Publication...' : 'Publier'} onPress={handleSave} disabled={loading} color={Colors[colorScheme].tint} />
          <View style={{ marginTop: 10 }}>
            <Button title="Annuler" onPress={() => router.back()} color={Colors[colorScheme].icon} />
          </View>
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
    height: 150,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: Colors[colorScheme].background,
  },
  buttonContainer: {
    marginTop: 20,
  },
});