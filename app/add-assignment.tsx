import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { TextInput, Button, StyleSheet, Alert, View, TouchableOpacity, Platform, ScrollView, useColorScheme as useRNColorScheme } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications'; // Added
import { Colors } from '@/constants/theme';

export default function AddAssignmentScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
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
        if (userCourses.length > 0) {
          setSelectedCourse(userCourses[0].id);
        }
      }
    };
    fetchUserCourses();

    // Request notification permissions
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission de notification', 'Veuillez activer les notifications pour recevoir des rappels de devoirs.');
      }
    })();
  }, [session]);

  const handleSave = async () => {
    if (!session) return Alert.alert('Erreur', 'Session non trouvée.');
    if (!title || !selectedCourse) return Alert.alert('Erreur', 'Titre et matière sont obligatoires.');

    try {
      setLoading(true);
      const { data: newAssignment, error } = await supabase.from('assignments').insert({
        title,
        description,
        course_id: selectedCourse,
        due_date: dueDate.toISOString(),
      }).select().single(); // Added .select().single()

      if (error) throw error;

      // Schedule notification
      if (newAssignment) {
        const notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: "Rappel de devoir",
            body: `N'oubliez pas votre devoir: ${title} pour le ${dueDate.toLocaleDateString('fr-FR')}`,
          },
          trigger: {
            date: dueDate,
          },
          identifier: newAssignment.id, // Use assignment ID as notification ID
        });
        console.log('Notification scheduled with ID:', notificationId);
      }

      Alert.alert('Succès', 'Le devoir a été ajouté et une notification a été planifiée.');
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

  return (
    <ScrollView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Ajouter un devoir</ThemedText>
      <View style={styles.card}>
        <ThemedText style={styles.label}>Matière</ThemedText>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedCourse}
            onValueChange={(itemValue) => setSelectedCourse(itemValue)}
            dropdownIconColor={Colors[colorScheme].icon} // For Android
            style={{ color: Colors[colorScheme].text }} // For iOS
          >
            {courses.map(course => <Picker.Item key={course.id} label={course.title || 'Sans titre'} value={course.id} />)}
          </Picker>
        </View>

        <ThemedText style={styles.label}>Titre du devoir</ThemedText>
        <TextInput
          placeholder="Ex: Rendre le projet de maths"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          placeholderTextColor={Colors[colorScheme].icon}
        />

        <ThemedText style={styles.label}>Description</ThemedText>
        <TextInput
          placeholder="(Optionnel)"
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.textArea]}
          multiline
          placeholderTextColor={Colors[colorScheme].icon}
        />

        <ThemedText style={styles.label}>Date d'échéance</ThemedText>
        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
          <ThemedText style={{ color: Colors[colorScheme].text }}>{dueDate.toLocaleDateString('fr-FR')}</ThemedText>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            testID="dateTimePicker"
            value={dueDate}
            mode="date"
            is24Hour={true}
            display="default"
            onChange={onDateChange}
            textColor={Colors[colorScheme].text} // For iOS
          />
        )}

        <View style={styles.buttonContainer}>
          <Button title={loading ? 'Enregistrement...' : 'Enregistrer'} onPress={handleSave} disabled={loading} color={Colors[colorScheme].tint} />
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
    height: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: Colors[colorScheme].background,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    alignItems: 'flex-start',
    backgroundColor: Colors[colorScheme].background,
  },
  buttonContainer: {
    marginTop: 20,
  },
});
