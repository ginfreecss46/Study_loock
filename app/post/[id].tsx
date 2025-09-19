import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { View, TextInput, Button, StyleSheet, Alert, FlatList, ActivityIndicator, useColorScheme as useRNColorScheme } from 'react-native';
import { Colors } from '@/constants/theme';

// Define types for clarity
type Reply = {
  id: string;
  created_at: string;
  content: string;
  profiles: { full_name: string } | null;
  post_reactions: { id: string }[]; // Added
  likes_count?: number; // Added
};
type Post = {
  id: string;
  created_at: string;
  title: string;
  content: string;
  user_id: string;
  profiles: { full_name: string } | null;
  post_reactions: { id: string }[]; // Added
  likes_count?: number; // Added
};

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const router = useRouter();
  const colorScheme = useRNColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);

  const [post, setPost] = useState<Post | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [newReply, setNewReply] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchPostAndReplies = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      // Fetch the main post
      const { data: postData, error: postError } = await supabase
        .from('forum_posts')
        .select('*, profiles!user_id(full_name), post_reactions(id)') // Modified
        .eq('id', id)
        .single();
      if (postError) throw postError;
      // Calculate likes_count for the post
      const postWithLikes = {
        ...postData,
        likes_count: postData?.post_reactions?.length || 0,
      };
      setPost(postWithLikes);

      // Fetch replies
      const { data: repliesData, error: repliesError } = await supabase
        .from('forum_post_replies')
        .select('*, profiles!user_id(full_name), post_reactions(id)') // Modified
        .eq('post_id', id)
        .order('created_at', { ascending: true });
      if (repliesError) throw repliesError;
      // Calculate likes_count for replies
      const repliesWithLikes = repliesData?.map(reply => ({
        ...reply,
        likes_count: reply.post_reactions?.length || 0,
      })) || [];
      setReplies(repliesWithLikes);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPostAndReplies();
  }, [fetchPostAndReplies]);

  const handleLike = async (targetId: string, targetType: 'post' | 'reply') => {
    if (!session) {
      Alert.alert('Erreur', 'Vous devez être connecté pour aimer.');
      return;
    }

    try {
      // Check if user already liked the post/reply
      const { data: existingLike, error: fetchError } = await supabase
        .from('post_reactions')
        .select('id')
        .eq(targetType === 'post' ? 'post_id' : 'reply_id', targetId) // Use post_id or reply_id
        .eq('user_id', session.user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError; // PGRST116 means no rows found

      if (existingLike) {
        // Unlike
        const { error } = await supabase
          .from('post_reactions')
          .delete()
          .eq('id', existingLike.id);
        if (error) throw error;
      } else {
        // Like
        const { error } = await supabase
          .from('post_reactions')
          .insert({
            [targetType === 'post' ? 'post_id' : 'reply_id']: targetId,
            user_id: session.user.id,
            type: 'like'
          });
        if (error) throw error;
      }
      fetchPostAndReplies(); // Refresh data to update like count
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  const renderReply = ({ item }: { item: Reply }) => (
    <View style={styles.replyContainer}>
      <ThemedText style={{ color: Colors[colorScheme].text }}>{item.content}</ThemedText>
      <ThemedText style={styles.metaText}>
        - {item.profiles?.full_name || 'Anonyme'} le {new Date(item.created_at).toLocaleDateString('fr-FR')}
      </ThemedText>
      <TouchableOpacity onPress={() => handleLike(item.id, 'reply')} style={styles.likeButton}>
        <Feather name={item.post_reactions.some(reaction => reaction.user_id === session?.user.id) ? "heart" : "heart-o"} size={20} color={Colors[colorScheme].tint} />
        <ThemedText style={styles.likeCount}>{item.likes_count || 0}</ThemedText>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return <ActivityIndicator size="large" style={{ flex: 1 }} color={Colors[colorScheme].tint} />;
  }

  if (!post) {
    return <View style={styles.container}><ThemedText style={{ color: Colors[colorScheme].text }}>Message non trouvé.</ThemedText></View>;
  }

  return (
    <FlatList
      style={styles.container}
      ListHeaderComponent={() => (
        <View style={styles.card}>
          <View style={styles.postHeader}>
            <ThemedText type="title" style={{ flex: 1, color: Colors[colorScheme].text }}>{post.title}</ThemedText>
            {session?.user.id === post.user_id && (
              <Button title="Modifier" onPress={() => router.push(`/edit-post/${post.id}`)} color={Colors[colorScheme].tint} />
            )}
          </View>
          <ThemedText style={styles.metaText}>
            Par {post.profiles?.full_name || 'Anonyme'} le {new Date(post.created_at).toLocaleDateString('fr-FR')}
          </ThemedText>
          <ThemedText style={styles.postContent}>{post.content}</ThemedText>
          <View style={styles.likeContainer}>
            <TouchableOpacity onPress={() => handleLike(post.id, 'post')} style={styles.likeButton}>
              <Feather name={post.post_reactions.some(reaction => reaction.user_id === session?.user.id) ? "heart" : "heart-o"} size={20} color={Colors[colorScheme].tint} />
              <ThemedText style={styles.likeCount}>{post.likes_count || 0}</ThemedText>
            </TouchableOpacity>
          </View>
          <ThemedText type="subtitle" style={styles.repliesHeader}>Réponses</ThemedText>
        </View>
      )}
      data={replies}
      renderItem={renderReply}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 16 }} // Added paddingHorizontal
      ListFooterComponent={() => (
        <View style={styles.replyInputContainer}>
          <TextInput
            placeholder="Votre réponse..."
            value={newReply}
            onChangeText={setNewReply}
            style={styles.input}
            multiline
            placeholderTextColor={Colors[colorScheme].icon}
          />
          <Button title="Répondre" onPress={handleAddReply} disabled={!newReply.trim()} color={Colors[colorScheme].tint} />
        </View>
      )}
      ListEmptyComponent={() => <ThemedText style={[styles.emptyText, { color: Colors[colorScheme].icon }]}>Aucune réponse pour le moment.</ThemedText>}
    />
  );
}

const getStyles = (colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors[colorScheme].background, paddingTop: 60 },
  card: {
    backgroundColor: Colors[colorScheme].card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colorScheme === 'light' ? 0.08 : 0.2,
    shadowRadius: 8,
    elevation: colorScheme === 'light' ? 3 : 5,
    borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent',
  },
  postHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 },
  postContent: { marginVertical: 16, fontSize: 16, lineHeight: 24, color: Colors[colorScheme].text },
  metaText: { color: Colors[colorScheme].icon, marginVertical: 4, fontSize: 12 },
  likeContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  likeButton: { flexDirection: 'row', alignItems: 'center' },
  likeCount: { marginLeft: 4, fontSize: 14, color: Colors[colorScheme].icon },
  repliesHeader: { marginTop: 20, marginBottom: 10, borderTopWidth: 1, borderTopColor: Colors[colorScheme].border, paddingTop: 10, fontSize: 18, fontWeight: 'bold', color: Colors[colorScheme].text },
  replyContainer: { backgroundColor: Colors[colorScheme].card, padding: 12, borderRadius: 8, marginBottom: 8, borderWidth: colorScheme === 'dark' ? StyleSheet.hairlineWidth : 0, borderColor: colorScheme === 'dark' ? Colors[colorScheme].border : 'transparent' },
  replyInputContainer: { marginTop: 20 },
  input: { borderWidth: 1, borderColor: Colors[colorScheme].border, padding: 12, borderRadius: 8, marginBottom: 10, backgroundColor: Colors[colorScheme].background, color: Colors[colorScheme].text },
  emptyText: { textAlign: 'center', color: Colors[colorScheme].icon, marginTop: 20, fontSize: 16 },
});