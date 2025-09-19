import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useFocusEffect, useRouter } from 'expo-router';
import { useState, useCallback, useEffect } from 'react';
import { FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, View, TextInput, useColorScheme as useRNColorScheme } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

type PostWithAuthor = {
  id: string;
  created_at: string;
  title: string;
  profiles: { full_name: string } | null;
  post_reactions: { id: string }[]; // Array of reaction IDs
};

export default function ForumScreen() {
  const { session } = useAuth(); // Added session
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchPosts = useCallback(async (queryText: string) => {
    try {
      setLoading(true);
      let query = supabase.from('forum_posts').select('id, created_at, title, profiles!user_id(full_name), post_reactions(id)'); // Select post_reactions.id to count them
      if (queryText) {
        query = query.ilike('title', `%${queryText}%`);
      }
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      // Calculate likes_count for each post
      const postsWithLikes = data?.map(post => ({
        ...post,
        likes_count: post.post_reactions.length,
      })) || [];

      setPosts(postsWithLikes);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => { fetchPosts(searchQuery); }, 500);
    return () => { clearTimeout(handler); };
  }, [searchQuery, fetchPosts]);

  const handleLike = async (postId: string) => {
    if (!session) {
      Alert.alert('Erreur', 'Vous devez être connecté pour aimer un message.');
      return;
    }

    try {
      // Check if user already liked the post
      const { data: existingLike, error: fetchError } = await supabase
        .from('post_reactions')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', session.user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError; // PGRST116 means no rows found

      if (existingLike) {
        // Unlike the post
        const { error } = await supabase
          .from('post_reactions')
          .delete()
          .eq('id', existingLike.id);
        if (error) throw error;
      } else {
        // Like the post
        const { error } = await supabase
          .from('post_reactions')
          .insert({ post_id: postId, user_id: session.user.id, type: 'like' });
        if (error) throw error;
      }
      fetchPosts(searchQuery); // Refresh posts to update like count
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  const renderItem = ({ item }: { item: PostWithAuthor }) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push(`/post/${item.id}`)}>
      <View style={styles.cardIcon}>
        <Feather name="message-square" size={24} color={Colors[colorScheme].tint} />
      </View>
      <View style={styles.cardContent}>
        <ThemedText type="defaultSemiBold" style={styles.cardTitle}>{item.title}</ThemedText>
        <ThemedText style={styles.cardMeta}>
          par {item.profiles?.full_name || 'Anonyme'} le {new Date(item.created_at).toLocaleDateString('fr-FR')}
        </ThemedText>
        <TouchableOpacity onPress={() => handleLike(item.id)} style={styles.likeButton}>
          <Feather name={item.post_reactions.some(reaction => reaction.id === session?.user.id) ? "heart" : "heart-o"} size={20} color={Colors[colorScheme].tint} />
          <ThemedText style={styles.likeCount}>{item.likes_count || 0}</ThemedText>
        </TouchableOpacity>
      </View>
      <Feather name="chevron-right" size={20} color={Colors[colorScheme].icon} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ThemedText type="title" style={styles.header}>Forum d'entraide</ThemedText>
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={Colors[colorScheme].icon} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un message..."
          placeholderTextColor={Colors[colorScheme].icon}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} style={{ marginTop: 20 }}/>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={() => (
            <ThemedText style={styles.emptyText}>Aucun message trouvé.</ThemedText>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add-post')}>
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
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2, // Match profile card
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 2 : 5, // Match profile card
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  cardIcon: { marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, marginBottom: 4, color: Colors[colorScheme].text },
  cardMeta: { fontSize: 12, color: Colors[colorScheme].icon },
  likeButton: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  likeCount: { marginLeft: 4, fontSize: 14, color: Colors[colorScheme].icon },
  emptyText: { textAlign: 'center', marginTop: 50, color: Colors[colorScheme].icon, fontSize: 16 },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors[colorScheme].fabForum,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});
