import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { ClassSchedule } from '@/types/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, Button, Alert, View, useColorScheme as useRNColorScheme, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

const daysOfWeek = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function ManageSchedulesScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSchedules = useCallback(async () => {
    if (!session) return;
    try {
      setLoading(true);
      const { data: userCourses, error: userCoursesError } = await supabase.from('user_courses').select('course_id').eq('user_id', session.user.id);
      if (userCoursesError) throw userCoursesError;
      const courseIds = userCourses.map(uc => uc.course_id);

      if (courseIds.length === 0) {
        setSchedules([]);
        return;
      }

      const { data, error } = await supabase.from('class_schedules').select('*, courses(title)').in('course_id', courseIds).order('day_of_week').order('start_time');
      if (error) throw error;
      setSchedules(data || []);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(useCallback(() => { fetchSchedules(); }, [fetchSchedules]));

  const handleDelete = async (scheduleId: string) => {
    Alert.alert(
      'Confirmer la suppression',
      'Êtes-vous sûr de vouloir supprimer cet horaire ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('class_schedules').delete().eq('id', scheduleId);
            if (error) {
              Alert.alert('Erreur', error.message);
            } else {
              fetchSchedules(); // Refresh the list
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: ClassSchedule }) => (
    <View style={styles.card}>
      <View>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>{item.courses.title}</ThemedText>
        <ThemedText style={styles.cardSubtitle}>{daysOfWeek[item.day_of_week]} de {item.start_time.slice(0, 5)} à {item.end_time.slice(0, 5)}</ThemedText>
        {item.location && <ThemedText style={styles.locationText}>Lieu: {item.location}</ThemedText>}
      </View>
      <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteButton}>
        <Feather name="trash-2" size={20} color={Colors[colorScheme].destructive} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Gérer les Horaires</ThemedText>
      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={schedules}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Aucun horaire de cours récurrent défini.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add-schedule')}>
        <Feather name="plus" size={30} color={Colors[colorScheme].background} />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background, paddingTop: 60 },
  header: { paddingHorizontal: 20, marginBottom: 20, fontSize: 28, fontWeight: 'bold', color: Colors[colorScheme].text },
  card: {
    backgroundColor: Colors[colorScheme].card,
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  cardTitle: { fontSize: 18, color: Colors[colorScheme].text },
  cardSubtitle: { fontSize: 14, color: Colors[colorScheme].icon, marginTop: 4 },
  locationText: { fontSize: 12, color: Colors[colorScheme].icon, marginTop: 4 },
  deleteButton: { padding: 8 },
  emptyText: { textAlign: 'center', marginTop: 50, color: Colors[colorScheme].icon, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors[colorScheme].tint,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});
