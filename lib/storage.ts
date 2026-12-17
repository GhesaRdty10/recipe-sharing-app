import { uuid } from 'expo';
import { fetch } from 'expo/fetch';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

const BUCKET = 'recipe-images';

export async function pickPhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted && permission.accessPrivileges !== 'limited') {
    throw new Error(permission.canAskAgain
      ? 'Allow photo access to choose an image. Tap the photo to try again.'
      : 'Allow photo access for Expo Go in Settings, then try again.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.75,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  return result.canceled ? null : result.assets[0].uri;
}

async function readPhoto(uri: string) {
  if (!uri.startsWith('file://')) throw new Error('Select the photo again.');
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Photo unavailable.');
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) throw new Error('Empty photo.');

  const extension = uri.split(/[?#]/)[0].split('.').pop()?.toLowerCase() ?? '';
  const formats: Record<string, string> = {
    jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp', gif: 'gif', heic: 'heic', heif: 'heif',
  };
  const format = formats[extension];
  if (!format) throw new Error('Unsupported photo format.');
  return { bytes, extension, contentType: `image/${format}` };
}

export async function uploadAvatar(userId: string, uri: string) {
  if (!supabase || !userId) throw new Error('Please log in again.');
  const { bytes, contentType } = await readPhoto(uri);
  const bucket = supabase.storage.from('avatars');
  const path = `${userId}/avatar`;
  const { error } = await bucket.upload(path, bytes, { contentType, upsert: true, cacheControl: '0' });
  if (error) throw error;
  return `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

export async function uploadRecipeImage(userId: string, uri: string) {
  if (!supabase || !userId) throw new Error('Please log in again.');
  const { bytes, extension, contentType } = await readPhoto(uri);
  const path = `${userId}/${uuid.v4()}.${extension}`;
  const bucket = supabase.storage.from(BUCKET);
  const { error } = await bucket.upload(path, bytes, { contentType, upsert: false });
  if (error) throw error;
  return { path, url: bucket.getPublicUrl(path).data.publicUrl };
}

// Accept only files created by this app in the author's own recipe-images folder.
export function ownedImagePaths(userId: string, urls: string[], retained: string[] = []) {
  if (!supabase) return [];
  const bucket = supabase.storage.from(BUCKET);
  const keep = new Set(retained.map(url => url.split(/[?#]/)[0]));
  const paths = new Set<string>();
  for (const url of urls) {
    const clean = url.split(/[?#]/)[0];
    const file = clean.split('/').pop();
    if (!file || !/^[a-z0-9_-]+\.(?:jpe?g|png|webp|gif|heic|heif)$/i.test(file)) continue;
    const path = `${userId}/${file}`;
    if (!keep.has(clean) && bucket.getPublicUrl(path).data.publicUrl === clean) paths.add(path);
  }
  return [...paths];
}

export async function removeRecipeImages(paths: string[]) {
  if (!paths.length) return true;
  if (!supabase) return false;
  try {
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    return !error;
  } catch {
    return false;
  }
}
