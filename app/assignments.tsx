import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Assignment } from '@/types/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, View, useColorScheme as useRNColorScheme } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications'; // Added
import { Colors } from '@/constants/theme';

export default function AssignmentsScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAssignments = useCallback(async () => {
    if (!session) return;
    try {
      setLoading(true);
      const { data: userCourses, error: userCoursesError } = await supabase.from('user_courses').select('course_id').eq('user_id', session.user.id);
      if (userCoursesError) throw userCoursesError;
      if (!userCourses || userCourses.length === 0) {
        setAssignments([]);
        return;
      }
      const courseIds = userCourses.map((uc) => uc.course_id);
      const { data: assignmentsData, error: assignmentsError } = await supabase.from('assignments').select('*, courses(title)').in('course_id', courseIds).order('due_date', { ascending: true });
      if (assignmentsError) throw assignmentsError;
      setAssignments(assignmentsData || []);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(useCallback(() => { fetchAssignments(); }, [fetchAssignments]));

  const handleDeleteAssignment = async (assignmentId: string) => {
    Alert.alert(
      'Confirmer la suppression',
      'Êtes-vous sûr de vouloir supprimer ce devoir ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.from('assignments').delete().eq('id', assignmentId);
              if (error) throw error;

              // Cancel scheduled notification
              await Notifications.cancelScheduledNotificationAsync(assignmentId);
              Alert.alert('Succès', 'Devoir supprimé et notification annulée.');
              fetchAssignments(); // Refresh the list
            } catch (error: any) {
              Alert.alert('Erreur', error.message);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Assignment }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>{item.title}</ThemedText>
        <ThemedText style={styles.cardSubtitle}>{item.courses.title}</ThemedText>
        <ThemedText style={styles.dueDate}>Pour le {new Date(item.due_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</ThemedText>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editButton} onPress={() => router.push(`/edit-assignment/${item.id}`)}>
          <Feather name="edit-2" size={20} color={Colors[colorScheme].tint} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteAssignment(item.id)}>
          <Feather name="trash-2" size={20} color={Colors[colorScheme].destructive} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Mes Devoirs</ThemedText>
      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={assignments}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Appuyez sur le bouton + pour ajouter un devoir.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add-assignment')}>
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
    marginBottom: 20, // Consistent spacing
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2, // Match profile card
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5, // Match profile card
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 18, color: Colors[colorScheme].text },
  cardSubtitle: { color: Colors[colorScheme].icon, marginVertical: 4 },
  dueDate: { fontSize: 12, color: Colors[colorScheme].icon, fontWeight: 'bold', marginTop: 8 },
  editButton: { padding: 8 },
  cardActions: { flexDirection: 'row', gap: 10 },
  deleteButton: { padding: 8 },
  emptyText: { textAlign: 'center', marginTop: 50, color: Colors[colorScheme].icon, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors[colorScheme].fabAssignments,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});
