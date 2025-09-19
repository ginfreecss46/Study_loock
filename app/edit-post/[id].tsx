import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, View, ActivityIndicator } from 'react-native';
import { Picker } from '@react-native-picker/picker';

export default function EditPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [originalUserId, setOriginalUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !session) return;

      const { data: postData, error } = await supabase.from('forum_posts').select('*').eq('id', id).single();
      if (error || !postData) {
        Alert.alert('Erreur', 'Impossible de charger le message.');
        setLoading(false);
        return;
      }

      // Security check
      if (postData.user_id !== session.user.id) {
        Alert.alert('Accès refusé', 'Vous n\'êtes pas l\'auteur de ce message.');
        router.back();
        return;
      }

      setTitle(postData.title);
      setContent(postData.content || '');
      setSelectedCourse(postData.course_id);
      setOriginalUserId(postData.user_id);

      const { data: courseData } = await supabase.from('user_courses').select('courses(*)').eq('user_id', session.user.id);
      if (courseData) {
        const userCourses = courseData.map(item => item.courses).filter((c): c is Course => c !== null);
        setCourses(userCourses);
      }

      setLoading(false);
    };
    fetchData();
  }, [id, session]);

  const handleUpdate = async () => {
    if (!id || !session || session.user.id !== originalUserId) return Alert.alert('Erreur', 'Action non autorisée.');
    if (!title) return Alert.alert('Erreur', 'Le titre est obligatoire.');

    try {
      setLoading(true);
      const { error } = await supabase.from('forum_posts').update({
        title,
        content,
        course_id: selectedCourse,
      }).eq('id', id);

      if (error) throw error;

      Alert.alert('Succès', 'Votre message a été mis à jour.');
      router.replace(`/post/${id}`); // Use replace to avoid back-loop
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
      <ThemedText type="title" style={styles.title}>Modifier le message</ThemedText>
      
      <ThemedText style={styles.label}>Titre</ThemedText>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} />

      <ThemedText style={styles.label}>Contenu</ThemedText>
      <TextInput value={content} onChangeText={setContent} style={[styles.input, styles.textArea]} multiline />

      <ThemedText style={styles.label}>Matière (optionnel)</ThemedText>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={selectedCourse} onValueChange={(itemValue) => setSelectedCourse(itemValue)}>
          <Picker.Item label="Aucune matière spécifique" value={undefined} />
          {courses.map(course => <Picker.Item key={course.id} label={course.title || 'Sans titre'} value={course.id} />)}
        </Picker>
      </View>

      <View style={styles.buttonContainer}>
        <Button title={loading ? 'Enregistrement...' : 'Enregistrer'} onPress={handleUpdate} disabled={loading} />
        <Button title="Annuler" onPress={() => router.back()} color="gray" />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 50 },
  title: { marginBottom: 20 },
  label: { marginBottom: 5, marginLeft: 2, color: 'gray' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 5, marginBottom: 15, backgroundColor: 'white' },
  textArea: { height: 150, textAlignVertical: 'top' },
  pickerContainer: { borderWidth: 1, borderColor: '#ddd', borderRadius: 5, marginBottom: 15, backgroundColor: 'white' },
  buttonContainer: { marginTop: 20 },
});
