import { ThemedText } from "@/components/themed-text";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Assignment, Profile } from "@/types/database";
import { useEffect, useState, useCallback } from "react";
import { ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, View, RefreshControl, useColorScheme as useRNColorScheme, Animated } from "react-native";
import { FontAwesome, Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors, Fonts } from "@/constants/theme";
import { LinearGradient } from 'expo-linear-gradient';

const quickActions = [
  { title: "Matières", icon: "book", route: "/courses" },
  { title: "Devoirs", icon: "check-square-o", route: "/assignments" },
  { title: "Entraide", icon: "users", route: "/forum" },
  { title: "Bibliothèque", icon: "folder", route: "/library" },
];

export default function HomeScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showGreeting, setShowGreeting] = useState(true);
  const animatedValue = useState(new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      setShowGreeting(false);
    }, 10000); // 10 seconds

    return () => clearTimeout(timer);
  }, []);

  const fetchData = useCallback(async () => {
    if (!session) return;
    try {
      const { data: profileData } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
      setProfile(profileData);

      const { data: userCourses, error: userCoursesError } = await supabase.from("user_courses").select("course_id").eq("user_id", session.user.id);
      if (userCoursesError) throw userCoursesError;
      if (!userCourses || userCourses.length === 0) {
        setAssignments([]);
        return;
      }
      const courseIds = userCourses.map((uc) => uc.course_id);
      const today = new Date();
      const oneWeekFromNow = new Date();
      oneWeekFromNow.setDate(today.getDate() + 7);
      const { data: assignmentsData, error: assignmentsError } = await supabase.from("assignments").select("*, courses(title)").in("course_id", courseIds).gte("due_date", today.toISOString()).lte("due_date", oneWeekFromNow.toISOString()).order("due_date", { ascending: true });
      if (assignmentsError) throw assignmentsError;
      setAssignments(assignmentsData || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) fetchData();
  }, [session]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const gradientColors = colorScheme === 'light'
    ? ['#ADD8E6', '#E0FFFF'] // Light Blue to Light Cyan
    : ['#2C3E50', '#34495E']; // Dark Blue-Gray to slightly lighter Dark Blue-Gray

  if (loading) {
    return <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ flex: 1, justifyContent: 'center' }} />;
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors[colorScheme].tint} />}
    >
      <LinearGradient colors={gradientColors} style={styles.headerBackground}>
        {showGreeting ? (
          <Animated.View style={[
            styles.headerContent,
            { opacity: animatedValue, transform: [{ translateY: animatedValue.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }
          ]}>
            <ThemedText style={styles.headerGreeting}>
              Bonjour, {profile?.full_name || 'Étudiant'} !
              <Feather name="smile" size={24} color={colorScheme === 'light' ? 'white' : Colors[colorScheme].text} />
            </ThemedText>
          </Animated.View>
        ) : (
          <View style={styles.headerContent}>
            <ThemedText style={styles.headerGreeting}>
              Actualités de l'utilisateur
            </ThemedText>
            {/* Here you would add content related to user's news/updates */}
          </View>
        )}
      </LinearGradient>

      <View style={styles.contentArea}>
        <ThemedText style={styles.sectionTitle}>Accès Rapide</ThemedText>
        <View style={styles.quickActionsGrid}>
          {quickActions.map((action) => (
            <TouchableOpacity key={action.title} style={styles.actionCard} onPress={() => router.push(action.route)}>
              <FontAwesome name={action.icon as any} size={28} color={Colors[colorScheme].tint} />
              <ThemedText style={styles.actionText}>{action.title}</ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        <ThemedText style={styles.sectionTitle}>Devoirs pour la semaine</ThemedText>
        {assignments.length > 0 ? (
          assignments.map(item => (
            <View key={item.id} style={styles.assignmentCard}>
              <ThemedText type="defaultSemiBold">{item.title}</ThemedText>
              <ThemedText style={styles.assignmentCourse}>{item.courses.title}</ThemedText>
              <ThemedText style={styles.dueDate}>Pour le {new Date(item.due_date).toLocaleDateString("fr-FR", { day: 'numeric', month: 'long' })}</ThemedText>
            </View>
          ))
        ) : (
          <ThemedText style={styles.emptyText}>Aucun devoir prévu. Profitez-en !</ThemedText>
        )}
      </View>
    </ScrollView>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background },
  headerBackground: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 20,
  },
  headerContent: {
    alignItems: 'center',
    paddingVertical: 20, // Added padding
  },
  headerGreeting: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    color: colorScheme === 'light' ? 'white' : Colors[colorScheme].text, 
    fontFamily: Fonts.rounded, // Use rounded font
    flexDirection: 'row', // Ensure icon is inline
    alignItems: 'center', // Align icon vertically
  },
  contentArea: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, color: Colors[colorScheme].text },
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  actionCard: {
    backgroundColor: Colors[colorScheme].card,
    width: '48%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 0,
    borderWidth: colorScheme === 'dark' ? 1 : 0,
    borderColor: Colors[colorScheme].border,
  },
  actionText: { marginTop: 12, fontWeight: '600', fontSize: 16, color: Colors[colorScheme].text },
  assignmentCard: {
    backgroundColor: Colors[colorScheme].card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 5,
    borderLeftColor: Colors[colorScheme].tint,
    borderWidth: colorScheme === 'dark' ? 1 : 0,
    borderColor: Colors[colorScheme].border,
  },
  assignmentCourse: { color: Colors[colorScheme].icon, marginVertical: 2 },
  dueDate: { marginTop: 4, fontSize: 12, color: Colors[colorScheme].icon },
  emptyText: { textAlign: 'center', marginTop: 20, color: Colors[colorScheme].icon, fontSize: 16 },
});
