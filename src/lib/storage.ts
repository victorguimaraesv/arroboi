import { authUid, LOT_MEDIA_BUCKET, MESSAGE_MEDIA_BUCKET, supabase } from './supabase';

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
 * Compressão leve no cliente (canvas → JPEG). Mantém a proporção e limita o lado
 * maior; usada em capa, avatar, galeria e foto de tópico antes do upload.
 */
export async function compressImage(file: File, maxSide = 1400, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

/** Comprime e envia (Supabase Storage quando configurado, data URL no modo local). */
export async function uploadImage(file: File, folder = 'profile', maxSide = 1400): Promise<string> {
  const compressed = await compressImage(file, maxSide);
  const named = new File(
    [compressed],
    `${file.name.replace(/\.\w+$/, '') || 'foto'}.jpg`,
    { type: compressed.type || 'image/jpeg' },
  );
  return uploadLotPhoto(named, folder);
}

/**
 * Envia a foto real do anúncio para o bucket público. Sem Supabase, retorna
 * a própria imagem local em data URL para o modo offline não perder o arquivo.
 */
export async function uploadLotPhoto(file: File, folder = 'lots'): Promise<string> {
  if (!supabase) return fileToDataUrl(file);
  const uid = await authUid();
  if (!uid) return fileToDataUrl(file);

  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from(LOT_MEDIA_BUCKET).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) return fileToDataUrl(file);

  const { data } = supabase.storage.from(LOT_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl || (await fileToDataUrl(file));
}

/**
 * Foto enviada no chat direto: comprime no aparelho (lado maior 1280 px) e
 * envia para o bucket `message-media` na pasta do próprio UID
 * (`<uid>/mensagens/...`). Sem Supabase/sessão, devolve data URL para o modo
 * local continuar mostrando a imagem sem perder o arquivo.
 */
export async function uploadMessageImage(file: File, maxSide = 1280): Promise<string> {
  const compressed = await compressImage(file, maxSide);
  const named = new File([compressed], 'foto.jpg', { type: compressed.type || 'image/jpeg' });
  if (!supabase) return fileToDataUrl(named);
  const uid = await authUid();
  if (!uid) return fileToDataUrl(named);

  const path = `${uid}/mensagens/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(MESSAGE_MEDIA_BUCKET).upload(path, named, {
    contentType: named.type || 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) return fileToDataUrl(named);

  const { data } = supabase.storage.from(MESSAGE_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl || (await fileToDataUrl(named));
}
