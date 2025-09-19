import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, View, useColorScheme as useRNColorScheme } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

// Define a more specific type for the data we fetch
type GradeWithDetails = {
  grade: number | null;
  assignments: {
    title: string;
    courses: {
      title: string;
    } | null;
  } | null;
};

export default function GradesScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [grades, setGrades] = useState<GradeWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGrades = useCallback(async () => {
    if (!session) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('grades')
        .select('grade, assignments(*, courses(title))')
        .eq('user_id', session.user.id);

      if (error) throw error;
      setGrades(data || []);
    } catch (error) {
      console.error('Error fetching grades:', error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      fetchGrades();
    }, [fetchGrades])
  );

  const renderItem = ({ item }: { item: GradeWithDetails }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>
          {item.assignments?.title || 'Devoir non défini'}
        </ThemedText>
        <ThemedText style={styles.cardSubtitle}>
          Matière: {item.assignments?.courses?.title || 'Matière non définie'}
        </ThemedText>
      </View>
      <ThemedText style={styles.gradeText}>{item.grade ?? 'N/A'}</ThemedText>
    </View>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Mes Notes</ThemedText>
      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={grades}
          renderItem={renderItem}
          keyExtractor={(item, index) => `${item.assignments?.title}-${index}`}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Appuyez sur le bouton + pour ajouter une note.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add-grade')}>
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
  gradeText: { fontSize: 24, fontWeight: 'bold', color: Colors[colorScheme].tint },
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