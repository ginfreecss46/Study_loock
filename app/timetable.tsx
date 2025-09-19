import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Assignment, ClassSchedule } from '@/types/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, Button, useColorScheme as useRNColorScheme } from 'react-native';
import { Agenda, LocaleConfig } from 'react-native-calendars';
import { Colors } from '@/constants/theme';
import { Feather } from '@expo/vector-icons';

// --- French Locale Configuration ---
LocaleConfig.locales['fr'] = {
  monthNames: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
  monthNamesShort: ['Janv.','Févr.','Mars','Avril','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'],
  dayNames: ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],
  dayNamesShort: ['Dim.','Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.'],
  today: "Aujourd'hui",
};
LocaleConfig.defaultLocale = 'fr';

// --- Helper to format date to 'YYYY-MM-DD' ---
const toDateString = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

export default function TimetableScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [items, setItems] = useState<{[key: string]: any[]}>({});
  const [loading, setLoading] = useState(true);

  const loadCalendarData = useCallback(async () => {
    if (!session) return;
    setLoading(true);

    try {
      const { data: userCourses, error: userCoursesError } = await supabase.from('user_courses').select('course_id').eq('user_id', session.user.id);
      if (userCoursesError) throw userCoursesError;
      const courseIds = userCourses.map(uc => uc.course_id);

      if (courseIds.length === 0) {
        setItems({});
        setLoading(false);
        return;
      }

      const { data: assignments, error: assignmentsError } = await supabase.from('assignments').select('*, courses(title)').in('course_id', courseIds);
      const { data: schedules, error: schedulesError } = await supabase.from('class_schedules').select('*, courses(title)').in('course_id', courseIds);

      if (assignmentsError || schedulesError) throw assignmentsError || schedulesError;

      const newItems: {[key: string]: any[]} = {};

      // 1. Process one-time assignments
      assignments?.forEach((assignment: Assignment) => {
        if (assignment.due_date) {
          const dateStr = toDateString(new Date(assignment.due_date));
          if (!newItems[dateStr]) newItems[dateStr] = [];
          newItems[dateStr].push({
            name: `Devoir: ${assignment.title}`,
            time: `Pour le ${new Date(assignment.due_date).toLocaleDateString('fr-FR')}`,
            location: assignment.courses.title,
            type: 'assignment',
          });
        }
      });

      // 2. Process recurring class schedules for the next 2 months
      const today = new Date();
      const twoMonthsLater = new Date(today);
      twoMonthsLater.setMonth(today.getMonth() + 2);

      for (let d = new Date(today); d <= twoMonthsLater; d.setDate(d.getDate() + 1)) {
        const dateStr = toDateString(d);
        if (!newItems[dateStr]) newItems[dateStr] = [];

        const dayOfWeek = d.getDay();
        schedules?.forEach((schedule: ClassSchedule) => {
          if (schedule.day_of_week === dayOfWeek) {
            newItems[dateStr].push({
              name: schedule.courses.title,
              time: `${schedule.start_time.slice(0, 5)} - ${schedule.end_time.slice(0, 5)}`,
              location: schedule.location,
              type: 'class',
            });
          }
        });
      }

      setItems(newItems);

    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(useCallback(() => { loadCalendarData(); }, [loadCalendarData]));

  const renderItem = (item: any) => (
    <TouchableOpacity style={styles.item}>
      <ThemedText style={styles.itemText}>{item.name}</ThemedText>
      <ThemedText style={styles.itemTime}>{item.time}</ThemedText>
      {item.location && <ThemedText style={styles.itemLocation}>{item.location}</ThemedText>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <ThemedText type="title" style={styles.headerTitle}>Emploi du temps</ThemedText>
        <TouchableOpacity onPress={() => router.push('/manage-schedules')} style={styles.manageButton}>
          <Feather name="settings" size={20} color={Colors[colorScheme].tint} />
          <ThemedText style={styles.manageButtonText}>Gérer</ThemedText>
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <Agenda
          items={items}
          renderItem={renderItem}
          showClosingKnob={true}
          pastScrollRange={2}
          futureScrollRange={2}
          theme={{
            backgroundColor: Colors[colorScheme].background,
            calendarBackground: Colors[colorScheme].background,
            dayTextColor: Colors[colorScheme].text,
            textSectionTitleColor: Colors[colorScheme].icon,
            selectedDayBackgroundColor: Colors[colorScheme].tint,
            selectedDayTextColor: Colors[colorScheme].text,
            todayTextColor: Colors[colorScheme].tint,
            dotColor: Colors[colorScheme].tint,
            selectedDotColor: Colors[colorScheme].text,
            arrowColor: Colors[colorScheme].tint,
            monthTextColor: Colors[colorScheme].text,
            textDayFontWeight: '300',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '300',
            textDayFontSize: 16,
            textMonthFontSize: 16,
            textDayHeaderFontSize: 13,
            agendaDayTextColor: Colors[colorScheme].text,
            agendaDayNumColor: Colors[colorScheme].text,
            agendaTodayColor: Colors[colorScheme].tint,
            agendaKnobColor: Colors[colorScheme].tint,
          }}
        />
      )}
    </View>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: Colors[colorScheme].background,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors[colorScheme].text,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors[colorScheme].card,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  manageButtonText: {
    marginLeft: 5,
    color: Colors[colorScheme].tint,
    fontWeight: 'bold',
  },
  item: {
    backgroundColor: Colors[colorScheme].card,
    flex: 1,
    borderRadius: 16,
    padding: 16,
    marginRight: 16,
    marginTop: 17,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  itemText: { fontWeight: 'bold', marginBottom: 5, color: Colors[colorScheme].text },
  itemTime: { fontSize: 14, color: Colors[colorScheme].icon },
  itemLocation: { fontSize: 12, color: Colors[colorScheme].icon, marginTop: 5 },
});
