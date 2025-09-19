import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, View, TouchableOpacity, ScrollView, useColorScheme as useRNColorScheme } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as DocumentPicker from 'expo-document-picker';
import { Colors } from '@/constants/theme';

export default function UploadDocumentScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [title, setTitle] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserCourses = async () => {
      if (!session) return;
      const { data } = await supabase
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

  const pickDocument = async () => {
    let result = await DocumentPicker.getDocumentAsync({});
    if (result.type !== 'cancel') {
      setSelectedFile(result);
    }
  };

  const handleUpload = async () => {
    if (!session) return Alert.alert('Erreur', 'Session non trouvée.');
    if (!title) return Alert.alert('Erreur', 'Le titre est obligatoire.');
    if (!selectedFile || selectedFile.type === 'cancel') return Alert.alert('Erreur', 'Veuillez sélectionner un fichier.');

    try {
      setLoading(true);
      const file = selectedFile.assets[0];
      
      // Fetch the file content as a blob
      const response = await fetch(file.uri);
      const blob = await response.blob();

      // Upload to Supabase Storage
      const filePath = `public/${selectedCourse || 'general'}/${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('documents') // Assumes a 'documents' bucket
        .upload(filePath, blob, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage.from('documents').getPublicUrl(filePath);
      if (!urlData) throw new Error("Impossible d'obtenir l'URL publique du fichier.");

      // Insert into documents table
      const { error: dbError } = await supabase.from('documents').insert({
        title,
        course_id: selectedCourse,
        user_id: session.user.id,
        file_url: urlData.publicUrl,
      });

      if (dbError) throw dbError;

      Alert.alert('Succès', 'Le document a été uploadé.');
      router.back();

    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Uploader un document</ThemedText>
      <View style={styles.card}>
        <ThemedText style={styles.label}>Titre du document</ThemedText>
        <TextInput
          placeholder="Ex: Résumé du chapitre 5"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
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

        <TouchableOpacity onPress={pickDocument} style={styles.fileButton}>
          <ThemedText style={{ color: Colors[colorScheme].tint }}>Choisir un fichier</ThemedText>
        </TouchableOpacity>
        {selectedFile && selectedFile.type === 'success' && (
          <ThemedText style={styles.fileName}>Fichier: {selectedFile.assets[0].name}</ThemedText>
        )}

        <View style={styles.buttonContainer}>
          <Button title={loading ? 'Upload en cours...' : 'Uploader'} onPress={handleUpload} disabled={loading} color={Colors[colorScheme].tint} />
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
  pickerContainer: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: Colors[colorScheme].background,
  },
  fileButton: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    alignItems: 'center',
    backgroundColor: Colors[colorScheme].background,
  },
  fileName: {
    textAlign: 'center',
    marginBottom: 20,
    color: Colors[colorScheme].text,
  },
  buttonContainer: {
    marginTop: 20,
  },
});
