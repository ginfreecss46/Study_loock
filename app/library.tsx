type DocumentWithDetails = {
  id: string;
  title: string;
  file_url: string;
  created_at: string; // Added
  users: {
    profiles: { full_name: string } | null;
  } | null;
  courses: { title: string } | null;
};

import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from 'react';
import { useState, useCallback, useEffect } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, View, TextInput, useColorScheme as useRNColorScheme, Linking, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router'; // Corrected import
import { Colors } from '@/constants/theme';

const getFileIcon = (fileUrl: string) => {
  const extension = fileUrl.split('.').pop()?.toLowerCase();
  switch (extension) {
    case 'pdf': return 'file-text';
    case 'doc':
    case 'docx': return 'file-text'; // Or 'file-word' if available
    case 'xls':
    case 'xlsx': return 'file-text'; // Or 'file-excel' if available
    case 'ppt':
    case 'pptx': return 'file-text'; // Or 'file-powerpoint' if available
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif': return 'image';
    case 'zip': return 'archive';
    default: return 'file';
  }
};

export default function LibraryScreen() {
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [documents, setDocuments] = useState<DocumentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDocuments = useCallback(async (queryText: string) => {
    try {
      setLoading(true);
      let query = supabase.from('documents').select('id, title, file_url, created_at, profiles(full_name), courses(title)');
      if (queryText) {
        query = query.ilike('title', `%${queryText}%`);
      }
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => { fetchDocuments(searchQuery); }, 500);
    return () => { clearTimeout(handler); };
  }, [searchQuery, fetchDocuments]);

  const handleDownload = (url: string) => {
    Linking.canOpenURL(url).then(supported => {
      if (supported) Linking.openURL(url);
      else Alert.alert('Erreur', `Impossible d'ouvrir ce lien: ${url}`);
    });
  };

  const renderItem = ({ item }: { item: DocumentWithDetails }) => (
    <TouchableOpacity style={styles.card} onPress={() => handleDownload(item.file_url)}>
      <View style={styles.cardIcon}>
        <Feather name={getFileIcon(item.file_url)} size={24} color={Colors[colorScheme].tint} />
      </View>
      <View style={styles.cardContent}>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>{item.title}</ThemedText>
        <ThemedText style={styles.cardMeta}>Matière: {item.courses?.title || 'N/A'}</ThemedText>
        <ThemedText style={styles.cardMeta}>Par: {item.users?.profiles?.full_name || 'Anonyme'}</ThemedText>
        <ThemedText style={styles.cardMeta}>Ajouté le: {new Date(item.created_at).toLocaleDateString('fr-FR')}</ThemedText>
      </View>
      <Feather name="download-cloud" size={24} color={Colors[colorScheme].icon} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Bibliothèque</ThemedText>
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={Colors[colorScheme].icon} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un document..."
          placeholderTextColor={Colors[colorScheme].icon}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={documents}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Aucun document trouvé.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/upload-document')}>
        <Feather name="plus" size={30} color={Colors[colorScheme].background} />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background, paddingTop: 60 },
  header: { paddingHorizontal: 20, marginBottom: 20, fontSize: 28, fontWeight: 'bold', color: Colors[colorScheme].text },
  searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 20 },
  searchIcon: { position: 'absolute', left: 15, zIndex: 1, color: Colors[colorScheme].icon },
  searchInput: {
    flex: 1,
    height: 50,
    backgroundColor: Colors[colorScheme].background,
    borderRadius: 10,
    paddingLeft: 45,
    paddingRight: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors[colorScheme].border,
    color: Colors[colorScheme].text,
  },
  card: {
    backgroundColor: Colors[colorScheme].card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 20, // Consistent spacing
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 2 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  cardIcon: { marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, marginBottom: 4, color: Colors[colorScheme].text },
  cardMeta: { fontSize: 12, color: Colors[colorScheme].icon },
  emptyText: { textAlign: 'center', marginTop: 50, color: Colors[colorScheme].icon, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors[colorScheme].fabLibrary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});