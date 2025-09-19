import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, View, useColorScheme as useRNColorScheme } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

export default function CoursesScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserCourses = useCallback(async () => {
    if (!session) return;
    try {
      setLoading(true);
      const { data, error } = await supabase.from('user_courses').select('courses(*)').eq('user_id', session.user.id);
      if (error) throw error;
      if (data) {
        const userCourses = data.map(item => item.courses).filter((c): c is Course => c !== null);
        setCourses(userCourses);
      }
    } catch (error) {
      console.error('Error fetching user courses:', error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(useCallback(() => { fetchUserCourses(); }, [fetchUserCourses]));

  const renderCourse = ({ item }: { item: Course }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>{item.title}</ThemedText>
        {item.description && <ThemedText style={styles.cardDescription}>{item.description}</ThemedText>}
      </View>
      <TouchableOpacity style={styles.editButton} onPress={() => router.push(`/edit-course/${item.id}`)}>
        <Feather name="edit-2" size={20} color={Colors[colorScheme].tint} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Mes Matières</ThemedText>
      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourse}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }} // To make space for FAB
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Appuyez sur le bouton + pour ajouter votre première matière.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add-course')}>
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
  cardDescription: { color: Colors[colorScheme].icon, marginTop: 4 },
  editButton: { padding: 8 },
  emptyText: { textAlign: 'center', marginTop: 50, color: Colors[colorScheme].icon, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors[colorScheme].fabCourses,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});
