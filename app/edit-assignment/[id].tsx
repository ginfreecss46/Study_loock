import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, View, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications'; // Added

export default function EditAssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !session) return;

      // 1. Fetch all user courses for the picker
      const { data: courseData } = await supabase.from('user_courses').select('courses(*)').eq('user_id', session.user.id);
      if (courseData) {
        const userCourses = courseData.map(item => item.courses).filter((c): c is Course => c !== null);
        setCourses(userCourses);
      }

      // 2. Fetch the specific assignment to edit
      const { data: assignmentData, error } = await supabase.from('assignments').select('*').eq('id', id).single();
      if (error) {
        Alert.alert('Erreur', 'Impossible de charger le devoir.');
        setLoading(false);
        return;
      }

      if (assignmentData) {
        setTitle(assignmentData.title || '');
        setDescription(assignmentData.description || '');
        setSelectedCourse(assignmentData.course_id);
        setDueDate(new Date(assignmentData.due_date || new Date()));
      }
      setLoading(false);
    };
    fetchData();
  }, [id, session]);

  const handleUpdate = async () => {
    if (!id) return;
    if (!title || !selectedCourse) return Alert.alert('Erreur', 'Titre et matière sont obligatoires.');

    try {
      setLoading(true);
      const { error } = await supabase.from('assignments').update({
        title,
        description,
        course_id: selectedCourse,
        due_date: dueDate.toISOString(),
      }).eq('id', id);

      if (error) throw error;

      // Cancel existing notification and schedule a new one
      await Notifications.cancelScheduledNotificationAsync(id as string);
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Rappel de devoir",
          body: `N'oubliez pas votre devoir: ${title} pour le ${dueDate.toLocaleDateString('fr-FR')}`,
        },
        trigger: {
          date: dueDate,
        },
        identifier: id as string, // Use assignment ID as notification ID
      });
      console.log('Notification updated with ID:', notificationId);

      Alert.alert('Succès', 'Le devoir a été mis à jour et la notification a été replanifiée.');
      router.back();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || dueDate;
    setShowDatePicker(Platform.OS === 'ios');
    setDueDate(currentDate);
  };

  if (loading) {
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Modifier le devoir</ThemedText>
      
      <ThemedText style={styles.label}>Matière</ThemedText>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={selectedCourse} onValueChange={(itemValue) => setSelectedCourse(itemValue)}>
          {courses.map(course => <Picker.Item key={course.id} label={course.title || 'Sans titre'} value={course.id} />)}
        </Picker>
      </View>

      <ThemedText style={styles.label}>Titre du devoir</ThemedText>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} />

      <ThemedText style={styles.label}>Description</ThemedText>
      <TextInput value={description} onChangeText={setDescription} style={[styles.input, styles.textArea]} multiline />

      <ThemedText style={styles.label}>Date d'échéance</ThemedText>
      <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
        <ThemedText>{dueDate.toLocaleDateString('fr-FR')}</ThemedText>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker value={dueDate} mode="date" display="default" onChange={onDateChange} />
      )}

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
  textArea: { height: 100, textAlignVertical: 'top' },
  pickerContainer: { borderWidth: 1, borderColor: '#ddd', borderRadius: 5, marginBottom: 15, backgroundColor: 'white' },
  dateButton: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 5, marginBottom: 15, alignItems: 'center', backgroundColor: 'white' },
  buttonContainer: { marginTop: 20 },
});
