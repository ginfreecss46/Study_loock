import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/types/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback } from 'react';
import { View, Button, StyleSheet, ActivityIndicator, Alert, Switch, ScrollView, TouchableOpacity, useColorScheme as useRNColorScheme, Image, Vibration } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, Fonts } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';

export default function ProfileScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [reminderNotifications, setReminderNotifications] = useState(true);
  const [communityNotifications, setCommunityNotifications] = useState(true);

  const fetchProfile = useCallback(async () => {
    if (!session) return;
    try {
      setLoading(true);
      const { data, error, status } = await supabase.from('profiles').select(`*`).eq('id', session.user.id).single();
      if (error && status !== 406) throw error;
      if (data) setProfile(data);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useFocusEffect(useCallback(() => { fetchProfile(); }, [fetchProfile]));

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Erreur', error.message);
  };

  const gradientColors = colorScheme === 'light'
    ? [Colors[colorScheme].gradientStart, Colors[colorScheme].gradientEnd]
    : [Colors[colorScheme].gradientStart, Colors[colorScheme].gradientEnd];

  if (loading) {
    return <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ flex: 1, justifyContent: 'center' }} />;
  }

  return (
    <ScrollView style={styles.container}>
      <LinearGradient colors={gradientColors} style={styles.headerBackground}>
        <View style={styles.headerContent}>
          <View style={styles.avatarContainer}>
            <Image
              source={{ uri: 'https://via.placeholder.com/100' }} // Placeholder image
              style={styles.avatar}
            />
            <View style={styles.statusIndicator} />
          </View>
          <ThemedText type="title" style={styles.headerName}>{profile?.full_name || 'Utilisateur'}</ThemedText>
          <ThemedText style={styles.headerEmail}>{session?.user.email}</ThemedText>
        </View>
      </LinearGradient>

      <View style={styles.contentContainer}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.cardTitle}>Informations</ThemedText>
            <TouchableOpacity onPress={() => router.push('/edit-profile')} style={styles.editButton}>
              <Feather name="edit-3" size={18} color={Colors[colorScheme].tint} />
            </TouchableOpacity>
          </View>
          <View style={styles.infoGrid}>
            <View style={styles.infoGridItem}>
              <View style={styles.infoItem}>
                <Feather name="user" size={18} color={Colors[colorScheme].tint} style={styles.infoIcon} />
                <ThemedText style={styles.infoText}>Nom: {profile?.full_name || 'Non défini'}</ThemedText>
              </View>
            </View>
            <View style={styles.infoGridItem}>
              <View style={styles.infoItem}>
                <Feather name="book-open" size={18} color={Colors[colorScheme].tint} style={styles.infoIcon} />
                <ThemedText style={styles.infoText}>Majeure: {profile?.major || 'Non définie'}</ThemedText>
              </View>
            </View>
            <View style={styles.infoGridItem}>
              <View style={styles.infoItem}>
                <Feather name="award" size={18} color={Colors[colorScheme].tint} style={styles.infoIcon} />
                <ThemedText style={styles.infoText}>Niveau: {profile?.level || 'Non défini'}</ThemedText>
              </View>
            </View>
            <View style={styles.infoGridItem}>
              <View style={styles.infoItem}>
                <Feather name="home" size={18} color={Colors[colorScheme].tint} style={styles.infoIcon} />
                <ThemedText style={[styles.infoText, { fontWeight: 'bold' }]}>Université: {profile?.university || 'Non définie'}</ThemedText>
              </View>
            </View>
            <View style={styles.infoGridItem}>
              <View style={styles.infoItem}>
                <Feather name="calendar" size={18} color={Colors[colorScheme].tint} style={styles.infoIcon} />
                <ThemedText style={[styles.infoText, { fontWeight: 'bold' }]}>Année académique: {profile?.academic_year || 'Non définie'}</ThemedText>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <ThemedText style={styles.cardTitle}>Paramètres</ThemedText>
          <View style={styles.settingItem}>
            <View style={{ flexShrink: 1, marginRight: 10 }}>
              <ThemedText>Rappels de devoirs</ThemedText>
              <ThemedText style={styles.settingDescription}>Recevez des notifications pour les devoirs à venir.</ThemedText>
            </View>
            <Switch 
              value={reminderNotifications} 
              onValueChange={(newValue) => {
                Vibration.vibrate(50); // Vibrate for 50ms
                setReminderNotifications(newValue);
              }}
              trackColor={{ false: Colors[colorScheme].icon, true: Colors[colorScheme].tint }}
              thumbColor={Colors[colorScheme].card}
              style={{ alignSelf: 'center' }}
            />
          </View>
          <View style={styles.settingItem}>
            <View style={{ flexShrink: 1, marginRight: 10 }}>
              <ThemedText>Notifications du forum</ThemedText>
              <ThemedText style={styles.settingDescription}>Soyez informé des nouvelles publications et réponses sur le forum.</ThemedText>
            </View>
            <Switch 
              value={communityNotifications} 
              onValueChange={(newValue) => {
                Vibration.vibrate(50); // Vibrate for 50ms
                setCommunityNotifications(newValue);
              }}
              trackColor={{ false: Colors[colorScheme].icon, true: Colors[colorScheme].tint }}
              thumbColor={Colors[colorScheme].card}
              style={{ alignSelf: 'center' }}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Feather name="log-out" size={20} color={Colors[colorScheme].text} style={{ marginRight: 10 }} />
          <ThemedText style={styles.logoutButtonText}>Déconnexion</ThemedText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background },
  headerBackground: {
    paddingTop: 70,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerName: { color: Colors[colorScheme].text, marginTop: 12, fontFamily: Fonts.rounded },
  headerEmail: { color: Colors[colorScheme].icon, fontSize: 16, marginBottom: 10 },
  avatarContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors[colorScheme].text,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2ECC71', // Green for online
    borderWidth: 2,
    borderColor: Colors[colorScheme].background,
  },
  contentContainer: { paddingHorizontal: 20 },
  card: { 
    backgroundColor: Colors[colorScheme].card, 
    padding: 20, 
    borderRadius: 16, 
    marginBottom: 30, // Increased spacing
    shadowColor: "#000", 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2, 
    shadowRadius: 8, 
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: Colors[colorScheme].text },
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  infoIcon: { marginRight: 10 },
  infoText: { fontSize: 15, color: Colors[colorScheme].text },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start', // Changed to flex-start
  },
  infoGridItem: {
    width: '49%', // Slightly less than half to allow for margin
    marginBottom: 15, // Increased spacing
    marginRight: '2%', // Space between columns
  },
  editButton: {
    backgroundColor: Colors[colorScheme].card,
    borderRadius: 20,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 },
  settingDescription: { fontSize: 12, color: Colors[colorScheme].icon, marginTop: 4 },
  logoutButton: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: 15, 
    borderRadius: 10, 
    backgroundColor: Colors[colorScheme].destructive, 
    marginTop: 10 
  },
  logoutButtonText: { color: Colors[colorScheme].text, marginLeft: 10, fontWeight: 'bold', fontSize: 16 },
});
