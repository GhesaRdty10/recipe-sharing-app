import Feather from '@expo/vector-icons/Feather';
import { uuid } from 'expo';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Choice, IconButton, PhotoField, RecipePage } from '../../components/RecipeForm';
import { useValidationShake } from '../../components/Motion';
import { BottomSheet, Button, ErrorText } from '../../components/ui';
import { fonts, radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { moveStep, useRecipeDraft, validateBasics, validateContents } from '../../context/RecipeDraftContext';
import { useTheme } from '../../context/ThemeContext';
import { publishRecipe, type PendingSave } from '../../hooks/useRecipe';
import { UNIT_OPTIONS, type Ingredient, type RecipeStep } from '../../types';

function AddRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={[styles.add, { borderColor: colors.focus }]}>
      <Feather name="plus" size={16} color={colors.link} />
      <Text style={[styles.small, { color: colors.link }]}>{label}</Text>
    </Pressable>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.small, { color: colors.textMuted }]}>{count}</Text>
    </View>
  );
}

export default function ManageRecipe() {
  const { colors, isDark } = useTheme();
  const keyboardAppearance = isDark ? 'dark' : 'light';
  const validation = useValidationShake();
  const { session } = useAuth();
  const { draft, setDraft, resetDraft } = useRecipeDraft();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const editing = !!editId;
  const router = useRouter();
  const [unitId, setUnitId] = useState<string>();
  const [submitted, setSubmitted] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [savedId, setSavedId] = useState('');
  const locked = useRef(false);
  const pending = useRef<PendingSave | null>(null);
  const unitItem = draft.ingredients.find(item => item.id === unitId);
  const issue = validateContents(draft);
  const field = [styles.input, { color: colors.text, backgroundColor: colors.surfaceElevated }];
  const panel = [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }];

  function updateIngredient(id: string, change: Partial<Ingredient>) {
    setDraft(prev => ({ ...prev, ingredients: prev.ingredients.map(item =>
      item.id === id ? { ...item, ...change } : item) }));
  }

  function updateStep(id: string, change: Partial<RecipeStep>) {
    setDraft(prev => ({ ...prev, steps: prev.steps.map(item =>
      item.id === id ? { ...item, ...change } : item) }));
  }

  async function publish() {
    if (locked.current || !session) return;
    Keyboard.dismiss();
    setError('');
    setSubmitted(true);
    if (issue) {
      validation.shake();
      return;
    }
    locked.current = true;
    try {
      const id = await publishRecipe(draft, session.user.id, setProgress, pending);
      setSavedId(id);
    } catch (e) {
      locked.current = false;
      setError(e instanceof Error ? e.message : 'Could not save the recipe. Please try again.');
    } finally {
      setProgress('');
    }
  }

  function finish(viewRecipe: boolean) {
    router.dismissTo('/(tabs)');
    if (viewRecipe) router.push({ pathname: '/recipe/[id]', params: { id: savedId } });
    resetDraft();
  }

  if (!savedId && (editId !== draft.id || (editing && draft.original?.authorId !== session?.user.id))) {
    return <Redirect href="/(tabs)" />;
  }
  if (!savedId && Object.keys(validateBasics(draft)).length) {
    return <Redirect href="/recipe-form/basics" />;
  }

  return (
    <RecipePage title="Ingredients & Steps" step={2}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/recipe-form/basics')}>
      <View style={styles.section}>
        <SectionHeader title="Ingredients" count={draft.ingredients.length} />
        {!draft.ingredients.length && <Text style={[styles.empty, { color: colors.textMuted }]}>
          Add the first ingredient with its quantity and unit.
        </Text>}
        {draft.ingredients.map((item, index) => (
          <View key={item.id} style={[...panel, styles.row, { padding: 10 }]}>
            <TextInput accessibilityLabel={`Ingredient ${index + 1} name`} placeholder="Ingredient name"
              keyboardAppearance={keyboardAppearance}
              placeholderTextColor={colors.textMuted} value={item.name} style={[...field, styles.flex]}
              onChangeText={name => updateIngredient(item.id, { name })} />
            <TextInput accessibilityLabel={`Ingredient ${index + 1} quantity`} placeholder="Qty"
              keyboardAppearance={keyboardAppearance}
              placeholderTextColor={colors.textMuted} value={item.quantity} style={[...field, styles.qty]}
              onChangeText={quantity => updateIngredient(item.id, { quantity })} />
            <Pressable accessibilityRole="button" accessibilityLabel={`Ingredient ${index + 1} unit, ${item.unit}`}
              style={[styles.unit, { backgroundColor: colors.surfaceElevated }]}
              onPress={() => { Keyboard.dismiss(); setUnitId(item.id); }}>
              <Text style={{ color: colors.text, fontFamily: fonts.medium, fontSize: 12 }}>{item.unit}</Text>
              <Feather name="chevron-down" size={13} color={colors.textMuted} />
            </Pressable>
            <IconButton icon="trash-2" danger label={`Delete ingredient ${index + 1}`}
              onPress={() => setDraft(prev => ({ ...prev,
                ingredients: prev.ingredients.filter(row => row.id !== item.id) }))} />
          </View>
        ))}
        <AddRow label="Add ingredient" onPress={() => {
          const ingredient: Ingredient = { id: uuid.v4(), name: '', quantity: '1', unit: 'tbsp' };
          setDraft(prev => ({ ...prev, ingredients: [...prev.ingredients, ingredient] }));
        }} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Cooking Steps" count={draft.steps.length} />
        {!draft.steps.length && <Text style={[styles.empty, { color: colors.textMuted }]}>
          Add the first step. You can include a photo with each instruction.
        </Text>}
        {draft.steps.map((step, index) => (
          <View key={step.id} style={panel}>
            <View style={styles.row}>
              <View style={[styles.number, { backgroundColor: colors.primary }]}>
                <Text style={[styles.small, { color: colors.onPrimary }]}>{index + 1}</Text>
              </View>
              <Text style={[styles.small, styles.flex, { color: colors.textMuted }]}>Step {index + 1}</Text>
              <IconButton icon="chevron-up" label={`Move step ${index + 1} up`} disabled={index === 0}
                onPress={() => setDraft(prev => ({ ...prev, steps: moveStep(prev.steps, index, index - 1) }))} />
              <IconButton icon="chevron-down" label={`Move step ${index + 1} down`}
                disabled={index === draft.steps.length - 1}
                onPress={() => setDraft(prev => ({ ...prev, steps: moveStep(prev.steps, index, index + 1) }))} />
              <IconButton icon="trash-2" danger label={`Delete step ${index + 1}`}
                onPress={() => setDraft(prev => ({ ...prev,
                  steps: prev.steps.filter(row => row.id !== step.id) }))} />
            </View>
            <TextInput multiline accessibilityLabel={`Step ${index + 1} instruction`}
              keyboardAppearance={keyboardAppearance}
              placeholder="Describe this cooking step..." placeholderTextColor={colors.textMuted}
              style={[...field, styles.instruction]} value={step.text}
              onChangeText={text => updateStep(step.id, { text })} />
            <PhotoField step={index + 1} uri={step.photo}
              onChange={photo => updateStep(step.id, { photo: photo || undefined })} />
          </View>
        ))}
        <AddRow label="Add step" onPress={() => {
          const step = { id: uuid.v4(), text: '' };
          setDraft(prev => ({ ...prev, steps: [...prev.steps, step] }));
        }} />
      </View>

      <Animated.View style={[styles.section, validation.style]}>
        {submitted && !!(issue || error) && <ErrorText message={issue || error} />}
        <Button label={editing ? (error ? 'Retry Save' : 'Save Changes') : (error ? 'Retry Publish' : 'Publish Recipe')}
          onPress={publish} busy={!!progress} />
      </Animated.View>

      {unitItem && (
        <BottomSheet title="Choose a unit" onClose={() => setUnitId(undefined)}>
          <View style={styles.units}>
            {UNIT_OPTIONS.map(unit => (
              <Choice key={unit} label={unit} selected={unitItem.unit === unit} onPress={() => {
                updateIngredient(unitItem.id, { unit });
                setUnitId(undefined);
              }} />
            ))}
          </View>
        </BottomSheet>
      )}

      {(!!progress || !!savedId) && (
        <Modal transparent visible onRequestClose={() => { if (savedId) finish(false); }}>
          <View accessibilityViewIsModal style={[styles.overlay, { backgroundColor: colors.dialogOverlay }]}>
            <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
              {savedId ? (
                <>
                  <View style={[styles.success, { backgroundColor: colors.easySurface }]}>
                    <Feather name="check-circle" size={54} color={colors.link} />
                  </View>
                  <Text accessibilityRole="header" style={[styles.dialogTitle, { color: colors.text }]}>
                    {editing ? 'Recipe Updated!' : 'Recipe Published!'}
                  </Text>
                  <Text style={[styles.message, { color: colors.textMuted }]}>
                    {editing ? 'Your changes are now live for the Dapur Bersama community.'
                      : 'Your dish is now shared with the Dapur Bersama community.'}
                  </Text>
                  <Button label="View Recipe" onPress={() => finish(true)} />
                  <Button label="Back to Home" secondary onPress={() => finish(false)} />
                </>
              ) : (
                <>
                  <ActivityIndicator size="large" color={colors.focus} />
                  <Text accessibilityLiveRegion="polite" style={[styles.message, { color: colors.text }]}>{progress}</Text>
                </>
              )}
            </View>
          </View>
        </Modal>
      )}
    </RecipePage>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  empty: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  flex: { flex: 1 },
  heading: { fontSize: 16, fontFamily: fonts.title, flex: 1 },
  small: { fontSize: 13, fontFamily: fonts.heading },
  add: {
    flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
    borderStyle: 'dashed', borderWidth: 1, minHeight: 46, borderRadius: radius.pill,
  },
  card: { padding: 14, gap: 10, borderWidth: 1, borderRadius: 18 },
  input: { paddingHorizontal: 9, paddingVertical: 10, minHeight: 42, borderRadius: 10, fontFamily: fonts.body, fontSize: 13 },
  instruction: { minHeight: 76, textAlignVertical: 'top' },
  qty: { width: 52, textAlign: 'center' },
  unit: { paddingHorizontal: 7, height: 42, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 3 },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  number: { alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 13 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, borderRadius: radius.panel, gap: 12, padding: 24 },
  success: { width: 96, height: 96, borderRadius: 48, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  dialogTitle: { fontFamily: fonts.title, fontSize: 20, textAlign: 'center' },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 6 },
});
