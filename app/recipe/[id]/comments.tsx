import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FeedMessage } from '../../../components/RecipeCards';
import { useToast } from '../../../components/Toast';
import { IconButton, Skeleton } from '../../../components/RecipeForm';
import { CommentItem, ConfirmDialog, ErrorText } from '../../../components/ui';
import { fonts, radius } from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useComments } from '../../../hooks/useComments';
import type { CommentItemData } from '../../../types';

export default function Comments() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  return <Thread key={`${id}/${session?.user.id ?? 'guest'}`} id={id} />;
}

function Thread({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { colors, isDark } = useTheme();
  const { session, requireSignIn } = useAuth();
  const { title, comments, loading, error, retry, save, remove } = useComments(id);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<CommentItemData>();
  const [editText, setEditText] = useState('');
  const [deleting, setDeleting] = useState<CommentItemData>();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const locked = useRef(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList<CommentItemData>>(null);
  const text = editing ? editText : draft;
  const ready = !loading && !error && !!title;
  const back = () => router.canGoBack() ? router.back() : router.replace({ pathname: '/recipe/[id]', params: { id } });

  function startEdit(comment: CommentItemData) {
    if (locked.current || comment.userId !== session?.user.id) return;
    setIssue('');
    setEditing(comment);
    setEditText(comment.text);
    input.current?.focus();
  }

  function cancelEdit() {
    setEditing(undefined);
    setEditText('');
    setIssue('');
  }

  async function submit() {
    if (locked.current || !text.trim()) return;
    if (!requireSignIn(editing ? 'edit a comment' : 'add a comment') || !session) return;
    locked.current = true;
    setBusy(true);
    setIssue('');
    try {
      await save(session.user.id, text, editing);
      toast(editing ? 'Comment updated' : 'Comment posted!');
      Keyboard.dismiss();
      if (editing) {
        cancelEdit();
      } else {
        setDraft('');
        list.current?.scrollToOffset({ offset: 0, animated: false });
      }
    } catch {
      setIssue('Could not save your comment. Check your connection and tap send to retry.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function requestDelete(comment: CommentItemData) {
    if (locked.current || comment.userId !== session?.user.id) return;
    Keyboard.dismiss();
    setIssue('');
    setDeleting(comment);
  }

  async function confirmDelete() {
    if (locked.current || !deleting || !session) return;
    locked.current = true;
    setBusy(true);
    setIssue('');
    try {
      await remove(session.user.id, deleting);
      toast('Comment deleted', true);
      if (editing?.id === deleting.id) cancelEdit();
      setDeleting(undefined);
    } catch {
      setIssue('Could not delete the comment. Check your connection and try again.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.surface }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, { borderColor: colors.border }]}>
          <IconButton icon="arrow-left" label="Back to recipe" onPress={back} />
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {ready ? `Comments (${comments.length})` : 'Comments'}
            </Text>
            {ready && <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textMuted }]}>{title}</Text>}
          </View>
        </View>
        <FlatList
          ref={list} style={{ backgroundColor: colors.bg }} data={ready ? comments : []}
          keyExtractor={item => item.id} contentContainerStyle={styles.list}
          keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <CommentItem comment={item}>
              {item.userId === session?.user.id && (
                <View style={styles.actions}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Edit comment: ${item.text}`} hitSlop={6}
                    disabled={busy} style={styles.action} onPress={() => startEdit(item)}>
                    <Feather name="edit-2" color={colors.link} size={13} />
                    <Text style={[styles.label, { color: colors.link }]}>Edit</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Delete comment: ${item.text}`} hitSlop={6}
                    disabled={busy} style={styles.action} onPress={() => requestDelete(item)}>
                    <Feather name="trash-2" color={colors.heart} size={13} />
                    <Text style={[styles.label, { color: colors.dangerText }]}>Delete</Text>
                  </Pressable>
                </View>
              )}
            </CommentItem>
          )}
          ListEmptyComponent={
            loading ? (
              <View accessible accessibilityLabel="Loading comments" accessibilityState={{ busy: true }} style={{ gap: 12 }}>
                <Skeleton height={86} /><Skeleton height={110} /><Skeleton height={86} />
              </View>
            ) : error ? (
              <FeedMessage title="Could not load comments" text="Check your connection and try again." retry={retry} />
            ) : !title ? (
              <FeedMessage icon="message-circle" title="Recipe unavailable" text="This recipe is no longer available." />
            ) : (
              <FeedMessage icon="message-circle" title="No comments yet"
                text="Share how this dish turned out or ask the cook a question." />
            )
          }
        />
        {ready && (
          <View style={[styles.footer, { borderColor: colors.border }]}>
            {!!issue && !deleting && <ErrorText message={issue} />}
            {editing && (
              <View style={[styles.editBar, { backgroundColor: colors.chip }]}>
                <Text style={[styles.label, { color: colors.chipText }]}>Editing your comment</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Cancel editing" disabled={busy}
                  hitSlop={8} onPress={cancelEdit}>
                  <Text style={[styles.label, { color: colors.chipText, textDecorationLine: 'underline' }]}>Cancel</Text>
                </Pressable>
              </View>
            )}
            {session ? (
              <View style={styles.composer}>
                <TextInput
                  ref={input} multiline editable={!busy} value={text}
                  keyboardAppearance={isDark ? 'dark' : 'light'}
                  accessibilityLabel={editing ? 'Update your comment' : 'Write a comment'}
                  placeholder={editing ? 'Update your comment...' : 'Write a friendly comment...'}
                  placeholderTextColor={colors.textMuted} style={[styles.field, {
                    backgroundColor: colors.surfaceElevated, color: colors.text,
                  }]}
                  onChangeText={value => {
                    setIssue('');
                    if (editing) setEditText(value);
                    else setDraft(value);
                  }}
                />
                <Pressable accessibilityRole="button" accessibilityLabel={editing ? 'Save changes' : 'Send comment'}
                  accessibilityState={{ disabled: busy || !text.trim(), busy: busy && !deleting }}
                  disabled={busy || !text.trim()} onPress={submit}
                  style={[styles.send, { backgroundColor: colors.primary, opacity: text.trim() ? 1 : 0.4 }]}>
                  {busy && !deleting ? <ActivityIndicator color={colors.onPrimary} />
                    : <Feather name={editing ? 'check' : 'send'} size={18} color={colors.onPrimary} />}
                </Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Sign in to add a comment"
                onPress={() => requireSignIn('add a comment')}
                style={[styles.guest, { backgroundColor: colors.surfaceElevated }]}>
                <Feather name="message-circle" color={colors.link} size={18} />
                <Text style={[styles.label, { color: colors.link, fontSize: 14 }]}>Sign in to add a comment</Text>
              </Pressable>
            )}
          </View>
        )}
        {deleting && (
          <ConfirmDialog title="Delete this comment?" description="This action cannot be undone."
            confirmLabel="Yes, Delete Comment" onConfirm={confirmDelete} busy={busy} error={issue}
            onCancel={() => { setIssue(''); setDeleting(undefined); }} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  title: { fontFamily: fonts.title, fontSize: 17 },
  subtitle: { fontFamily: fonts.body, fontSize: 12 },
  list: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  actions: { flexDirection: 'row', gap: 20, marginTop: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 30 },
  label: { fontFamily: fonts.semibold, fontSize: 12 },
  footer: { paddingHorizontal: 16, paddingVertical: 12, gap: 8, borderTopWidth: 1 },
  editBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  field: {
    flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, paddingHorizontal: 16,
    paddingVertical: 12, fontFamily: fonts.body, fontSize: 14, lineHeight: 21,
  },
  send: { height: 46, width: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  guest: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
    minHeight: 46, borderRadius: radius.pill,
  },
});
