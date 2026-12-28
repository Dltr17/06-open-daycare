export const MAX_POST_PHOTOS = 3;
export const MAX_ORIGINAL_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_OPTIMIZED_WIDTH = 1600;
export const PHOTO_QUALITY = 0.8;

export interface OptimizedPhoto {
  file: File;
  previewUrl: string;
  name: string;
  width: number;
  height: number;
}

export interface PhotoPreparationResult {
  photos: OptimizedPhoto[];
  error?: string;
  warning?: string;
}

export const photoUploadMessages = {
  tooLarge: "Cada foto debe pesar menos de 5 MB.",
  maxCount: "Podés adjuntar hasta 3 fotos.",
  processFailed: "No pudimos procesar alguna foto. Intentá con otra imagen.",
} as const;

type CanvasWithToBlob = HTMLCanvasElement & {
  toBlob: (
    callback: BlobCallback,
    type?: string,
    quality?: number,
  ) => void;
};

function encodeCanvas(canvas: CanvasWithToBlob, type: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, PHOTO_QUALITY);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(sourceUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("Failed to decode image"));
    };
    image.src = sourceUrl;
  });
}

async function optimizePhoto(file: File): Promise<OptimizedPhoto> {
  const image = await loadImage(file);
  const naturalWidth = image.naturalWidth || 1;
  const naturalHeight = image.naturalHeight || 1;
  const scale = Math.min(1, MAX_OPTIMIZED_WIDTH / naturalWidth);
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas") as CanvasWithToBlob;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas is unavailable");
  }
  context.drawImage(image, 0, 0, width, height);

  let blob = await encodeCanvas(canvas, "image/webp");
  let extension = "webp";

  // Some browsers ignore unsupported WebP and silently return image/png.
  if (!blob || blob.type !== "image/webp") {
    blob = await encodeCanvas(canvas, "image/jpeg");
    extension = "jpg";
  }
  if (!blob) {
    throw new Error("Failed to encode image");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
  const optimized = new File([blob], `${baseName}.${extension}`, {
    type: blob.type,
  });

  return {
    file: optimized,
    previewUrl: URL.createObjectURL(optimized),
    name: file.name,
    width,
    height,
  };
}

export async function preparePostPhotos(
  selectedFiles: File[],
  currentCount: number,
): Promise<PhotoPreparationResult> {
  const images = selectedFiles.filter((file) => file.type.startsWith("image/"));
  const remaining = Math.max(0, MAX_POST_PHOTOS - currentCount);
  const candidates = images.slice(0, remaining);
  const warning =
    images.length > remaining ? photoUploadMessages.maxCount : undefined;

  const accepted: File[] = [];
  let error: string | undefined;

  for (const file of candidates) {
    if (file.size > MAX_ORIGINAL_PHOTO_BYTES) {
      error = photoUploadMessages.tooLarge;
      continue;
    }
    accepted.push(file);
  }

  const photos: OptimizedPhoto[] = [];
  for (const file of accepted) {
    try {
      photos.push(await optimizePhoto(file));
    } catch {
      error = photoUploadMessages.processFailed;
    }
  }

  return { photos, error, warning };
}
