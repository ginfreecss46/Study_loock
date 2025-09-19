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
import { Colors } from '@/constants/theme';

const daysOfWeek = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function AddScheduleScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>();
  const [dayOfWeek, setDayOfWeek] = useState(1); // Default to Monday
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [location, setLocation] = useState('');
  const [showPicker, setShowPicker] = useState<{show: boolean, type: 'start' | 'end'}>({show: false, type: 'start'});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserCourses = async () => {
      if (!session) return;
      const { data } = await supabase.from('user_courses').select('courses(*)').eq('user_id', session.user.id);
      if (data) {
        const userCourses = data.map(item => item.courses).filter((c): c is Course => c !== null);
        setCourses(userCourses);
        if (userCourses.length > 0) setSelectedCourse(userCourses[0].id);
      }
    };
    fetchUserCourses();
  }, [session]);

  const handleSave = async () => {
    if (!session || !selectedCourse) return Alert.alert('Erreur', 'Veuillez sélectionner une matière.');

    try {
      setLoading(true);
      const { error } = await supabase.from('class_schedules').insert({
        course_id: selectedCourse,
        day_of_week: dayOfWeek,
        start_time: startTime.toTimeString().slice(0, 8),
        end_time: endTime.toTimeString().slice(0, 8),
        location,
      });

      if (error) throw error;
      Alert.alert('Succès', 'L\'horaire a été ajouté.');
      router.back();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || (showPicker.type === 'start' ? startTime : endTime);
    setShowPicker({show: Platform.OS === 'ios', type: showPicker.type});
    if (showPicker.type === 'start') {
      setStartTime(currentDate);
    } else {
      setEndTime(currentDate);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Ajouter un Horaire</ThemedText>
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

        <ThemedText style={styles.label}>Jour de la semaine</ThemedText>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={dayOfWeek}
            onValueChange={(itemValue) => setDayOfWeek(itemValue)}
            dropdownIconColor={Colors[colorScheme].icon} // For Android
            style={{ color: Colors[colorScheme].text }} // For iOS
          >
            {daysOfWeek.map((day, index) => <Picker.Item key={index} label={day} value={index} />)}
          </Picker>
        </View>

        <View style={styles.timeRow}>
          <View style={styles.timeContainer}>
            <ThemedText style={styles.label}>Heure de début</ThemedText>
            <TouchableOpacity onPress={() => setShowPicker({show: true, type: 'start'})} style={styles.timeButton}>
              <ThemedText style={{ color: Colors[colorScheme].text }}>{startTime.toLocaleTimeString('fr-FR').slice(0, 5)}</ThemedText>
            </TouchableOpacity>
          </View>
          <View style={styles.timeContainer}>
            <ThemedText style={styles.label}>Heure de fin</ThemedText>
            <TouchableOpacity onPress={() => setShowPicker({show: true, type: 'end'})} style={styles.timeButton}>
              <ThemedText style={{ color: Colors[colorScheme].text }}>{endTime.toLocaleTimeString('fr-FR').slice(0, 5)}</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {showPicker.show && (
          <DateTimePicker
            testID="timePicker"
            value={showPicker.type === 'start' ? startTime : endTime}
            mode="time"
            is24Hour={true}
            display="default"
            onChange={onTimeChange}
            textColor={Colors[colorScheme].text} // For iOS
          />
        )}

        <ThemedText style={styles.label}>Lieu (optionnel)</ThemedText>
        <TextInput
          placeholder="Ex: Salle B203"
          value={location}
          onChangeText={setLocation}
          style={styles.input}
          placeholderTextColor={Colors[colorScheme].icon}
        />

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
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  timeContainer: {
    flex: 1,
    // marginHorizontal: 5, // Removed to avoid double margin with input
  },
  timeButton: {
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    alignItems: 'flex-start',
    backgroundColor: Colors[colorScheme].background,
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
