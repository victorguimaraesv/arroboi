import { authUid, LOT_MEDIA_BUCKET, supabase } from './supabase';

export const MAX_LOT_PHOTO_BYTES = 8 * 1024 * 1024;

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Não foi possível ler a foto.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Envia a foto real do anúncio para o bucket público. Sem Supabase, retorna
 * a própria imagem local em data URL para o modo offline não perder o arquivo.
 */
export async function uploadLotPhoto(file: File): Promise<string> {
  if (!supabase) return fileToDataUrl(file);
  const uid = await authUid();
  if (!uid) return fileToDataUrl(file);

  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from(LOT_MEDIA_BUCKET).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) return fileToDataUrl(file);

  const { data } = supabase.storage.from(LOT_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl || (await fileToDataUrl(file));
}
