import { supabase } from "@/integrations/supabase/client";

const BUCKET = "training-thumbnails";
const WIDTH = 480;

/** Reduz uma foto grande para uma versão leve, própria para listas. */
async function shrink(source: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1, WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("thumbnail"))), "image/jpeg", 0.8),
  );
}

/** Cria e guarda a miniatura; devolve o endereço público. */
export async function uploadThumbnail(source: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, await shrink(source), { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Cria a miniatura a partir da capa que o treino já tem no armazenamento privado. */
export async function createThumbnailForTraining(trainingId: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke("sign-training-video", {
    body: { training_id: trainingId, field: "main" },
  });
  if (error || !data?.url) throw error ?? new Error("cover");
  const response = await fetch(data.url);
  if (!response.ok) throw new Error(`cover ${response.status}`);
  const thumbnail_url = await uploadThumbnail(await response.blob());
  const { error: saveError } = await supabase.from("trainings").update({ thumbnail_url }).eq("id", trainingId);
  if (saveError) throw saveError;
}
