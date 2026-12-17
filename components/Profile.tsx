import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius, shadows } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useProfile, type ProfileChanges, type PublicProfile } from '../hooks/useProfile';
import { pickPhoto } from '../lib/storage';
import { IconButton, Skeleton } from './RecipeForm';
import { FadeUp, useValidationShake } from './Motion';
import { useToast } from './Toast';
import { Avatar, BottomSheet, Button, ErrorText, Input } from './ui';

function ProfileEditor({ profile, onSave, onClose }: {
  profile: PublicProfile;
  onSave: (changes: ProfileChanges) => Promise<void>;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [name, setName] = useState(profile.name);
  const validation = useValidationShake();
  const toast = useToast();
  const [bio, setBio] = useState(profile.bio);
  const [photo, setPhoto] = useState<string>();
  const [issue, setIssue] = useState('');
  const [operation, setOperation] = useState<'pick' | 'save'>();
  const locked = useRef(false);

  async function choosePhoto() {
    if (locked.current) return;
    locked.current = true;
    Keyboard.dismiss();
    setOperation('pick');
    setIssue('');
    try {
      const uri = await pickPhoto();
      if (uri) setPhoto(uri);
    } catch (error) {
      setIssue(error instanceof Error && error.message.startsWith('Allow photo access')
        ? error.message : 'Could not open Photos. Please try again.');
    } finally {
      setOperation(undefined);
      locked.current = false;
    }
  }

  async function save() {
    if (locked.current) return;
    Keyboard.dismiss();
    if (!name.trim()) {
      validation.shake();
      setIssue('Please enter a display name.');
      return;
    }
    locked.current = true;
    setOperation('save');
    setIssue('');
    try {
      await onSave({ name, bio, photo });
      onClose();
      toast('Profile updated!');
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setIssue(message.startsWith('Could not upload') || message.startsWith('Your photo uploaded')
        ? message : 'Could not save your profile. Check your connection and retry.');
    } finally {
      setOperation(undefined);
      locked.current = false;
    }
  }

  return (
    <BottomSheet title="Edit Profile" onClose={onClose} busy={!!operation}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose profile photo"
        disabled={!!operation} onPress={choosePhoto} style={styles.photo}>
        <Avatar author={{ ...profile, name: name.trim() || profile.name, avatarUrl: photo ?? profile.avatarUrl }} size={84} />
        <View style={[styles.row, { gap: 6 }]}>
          <Feather name="image" size={16} color={colors.link} />
          <Text style={[styles.actionText, { color: colors.link }]}>
            {operation === 'pick' ? 'Opening Photos…' : photo || profile.avatarUrl ? 'Change photo' : 'Choose photo'}
          </Text>
        </View>
      </Pressable>
      <Animated.View style={validation.style}>
        <Input label="Display Name" placeholder="Your name" autoCapitalize="words" editable={!operation}
          value={name} onChangeText={value => { setName(value); setIssue(''); }} />
      </Animated.View>
      <Input label="Bio" multiline placeholder="Tell the community what you love cooking..."
        editable={!operation} value={bio} onChangeText={setBio} />
      {!!issue && <ErrorText message={issue} />}
      {operation === 'save' && (
        <Text accessibilityLiveRegion="polite" style={[styles.muted, { color: colors.textMuted }]}>
          {photo ? 'Uploading your photo and saving your profile…' : 'Saving your profile…'}
        </Text>
      )}
      <Button label="Save Profile" onPress={save} busy={operation === 'save'} disabled={operation === 'pick'} />
    </BottomSheet>
  );
}

export function Profile({ id, ownTab = false }: { id: string; ownTab?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { session } = useAuth();
  const owner = session?.user.id === id;
  const [editing, setEditing] = useState(false);
  const { profile, loading, error, retry, save } = useProfile(id);
  const muted = [styles.muted, { color: colors.textMuted }];
  const title = [styles.title, { color: colors.text }];
  return (
    <SafeAreaView style={{ flex: 1 }} edges={ownTab ? ['top', 'left', 'right'] : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          {ownTab ? <Text accessibilityRole="header" style={title}>Profile</Text> : (
            <IconButton icon="arrow-left" label="Go back"
              onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} />
          )}
          {owner && <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />}
        </View>
        {loading ? (
          <View accessible accessibilityLabel="Loading profile" accessibilityState={{ busy: true }} style={{ gap: 16 }}>
            <Skeleton height={220} /><Skeleton height={140} />
          </View>
        ) : error ? (
          <>
            <ErrorText message="Could not load this profile." />
            <Button label="Try Again" onPress={retry} />
          </>
        ) : !profile ? (
          <>
            <ErrorText message="This profile is unavailable." />
            <Button label="Try Again" onPress={retry} />
          </>
        ) : (
          <>
            <View style={[styles.panel, { backgroundColor: colors.surface }]}>
              <Avatar author={profile} size={84} />
              <Text accessibilityRole="header" style={title}>{profile.name}</Text>
              {!!profile.bio && <Text style={[...muted, { textAlign: 'center' }]}>{profile.bio}</Text>}
              <View style={[styles.stats, { borderColor: colors.border }]}>
                <View accessible style={[styles.stat, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={title}>{profile.recipes.length}</Text>
                  <Text style={muted}>Recipes Shared</Text>
                </View>
                <View accessible style={[styles.stat, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={title}>{profile.recipes.reduce((sum, item) => sum + item.likes, 0)}</Text>
                  <Text style={muted}>Total Likes</Text>
                </View>
              </View>
              {owner && (
                <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => setEditing(true)}
                  style={({ pressed }) => [styles.edit, { backgroundColor: pressed ? colors.chipPressed : colors.chip }]}>
                  <Feather name="edit-2" size={14} color={colors.chipText} />
                  <Text style={[styles.actionText, { color: colors.chipText }]}>Edit profile</Text>
                </Pressable>
              )}
            </View>
            <Text accessibilityRole="header" style={[...title, { fontSize: 17 }]}>
              {owner ? 'My Recipes' : `Recipes by ${profile.name.split(' ')[0]}`}
            </Text>
            {!profile.recipes.length && <Text style={muted}>No recipes published yet.</Text>}
            <FadeUp style={styles.grid}>
              {profile.recipes.map(item => (
                <Pressable accessibilityRole="button" key={item.id}
                  accessibilityLabel={`${item.title}, ${item.minutes} minutes, ${item.likes} likes`}
                  style={[styles.card, { backgroundColor: colors.surface }]}
                  onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: item.id } })}>
                  <Image source={{ uri: item.image }} style={styles.image} />
                  <Text numberOfLines={1} style={{ color: colors.text, fontFamily: fonts.heading, fontSize: 13 }}>
                    {item.title}
                  </Text>
                  <View style={styles.row}>
                    <Feather name="clock" size={13} color={colors.accent} />
                    <Text style={[...muted, { flex: 1 }]}>{item.minutes}m</Text>
                    <Feather name="heart" size={13} color={colors.heart} />
                    <Text style={muted}>{item.likes}</Text>
                  </View>
                </Pressable>
              ))}
            </FadeUp>
          </>
        )}
      </ScrollView>
      {owner && editing && session && profile && (
        <ProfileEditor profile={profile} onClose={() => setEditing(false)}
          onSave={changes => save(session.user.id, changes)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photo: { alignItems: 'center', gap: 8, alignSelf: 'center', paddingHorizontal: 12 },
  actionText: { fontFamily: fonts.heading, fontSize: 13 },
  edit: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24, minHeight: 44, borderRadius: radius.pill, marginTop: 6 },
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, gap: 16 },
  title: { fontFamily: fonts.title, fontSize: 20 },
  muted: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  panel: { padding: 20, borderRadius: radius.panel, boxShadow: shadows.panel, gap: 10, alignItems: 'center' },
  stats: { flexDirection: 'row', gap: 10, borderTopWidth: 1, paddingTop: 14, marginTop: 6 },
  stat: { flex: 1, padding: 10, alignItems: 'center', borderRadius: radius.input },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48%', padding: 10, gap: 6, borderRadius: 18, boxShadow: shadows.row },
  image: { width: '100%', height: 112, borderRadius: radius.input },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
