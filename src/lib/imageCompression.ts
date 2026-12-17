import imageCompression from "browser-image-compression";
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { storage, isFirebaseConfigured } from "./firebase";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_RAW_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET
);

export interface UploadedImagePair {
  mainUrl: string;
  thumbnailUrl: string;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Unsupported format (${file.type || "unknown"}). Please upload JPEG, PNG, or WebP.`;
  }
  if (file.size > MAX_RAW_SIZE_BYTES) {
    return `File "${file.name}" exceeds 15 MB. Please choose a smaller photograph.`;
  }
  return null;
}

/**
 * Compresses an image file for main product display (~1200px, 84% quality, WebP)
 * and generates a ~400px thumbnail for fast grid loading.
 */
export async function compressJewelleryImage(file: File): Promise<{
  mainFile: File;
  thumbFile: File;
}> {
  const mainOptions = {
    maxSizeMB: 0.65,
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    fileType: "image/webp" as const,
    initialQuality: 0.84,
  };

  const thumbOptions = {
    maxSizeMB: 0.15,
    maxWidthOrHeight: 400,
    useWebWorker: true,
    fileType: "image/webp" as const,
    initialQuality: 0.8,
  };

  const [mainBlob, thumbBlob] = await Promise.all([
    imageCompression(file, mainOptions),
    imageCompression(file, thumbOptions),
  ]);

  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const mainFile = new File([mainBlob], `${baseName}.webp`, { type: "image/webp" });
  const thumbFile = new File([thumbBlob], `${baseName}-thumb.webp`, {
    type: "image/webp",
  });

  return { mainFile, thumbFile };
}

function toCloudinaryThumbnail(secureUrl: string): string {
  return secureUrl.replace(
    "/upload/",
    "/upload/w_400,c_limit,q_80,f_webp/"
  );
}

function uploadToCloudinary(
  file: File,
  folder: string,
  onProgress?: (pct: number) => void
): Promise<UploadedImagePair> {
  return new Promise((resolve, reject) => {
    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET || "");
    formData.append("folder", `lakshmi-narayan-jewellers/${folder}`);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText) as { secure_url?: string };
          if (!res.secure_url) {
            reject(new Error("Cloudinary did not return an image URL."));
            return;
          }
          resolve({
            mainUrl: res.secure_url,
            thumbnailUrl: toCloudinaryThumbnail(res.secure_url),
          });
        } catch {
          reject(new Error("Invalid response from Cloudinary."));
        }
      } else {
        reject(new Error(`Cloudinary upload failed (${xhr.status}). Check your cloud name and unsigned upload preset.`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading to Cloudinary."));
    xhr.send(formData);
  });
}

function uploadWithProgress(
  path: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  if (!isFirebaseConfigured || !storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const storageRef = ref(storage, path);
  const task = uploadBytesResumable(storageRef, file, {
    contentType: file.type,
    cacheControl: "public, max-age=31536000",
  });

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}

export async function uploadJewelleryImage(
  file: File,
  folder: string,
  onProgress?: (pct: number) => void
): Promise<UploadedImagePair> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const { mainFile, thumbFile } = await compressJewelleryImage(file);

  if (isCloudinaryConfigured) {
    return uploadToCloudinary(mainFile, folder, onProgress);
  }

  if (isFirebaseConfigured && storage) {
    const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const [mainUrl, thumbnailUrl] = await Promise.all([
      uploadWithProgress(`${folder}/${uniquePrefix}-main.webp`, mainFile, onProgress),
      uploadWithProgress(`${folder}/${uniquePrefix}-thumb.webp`, thumbFile),
    ]);
    return { mainUrl, thumbnailUrl };
  }

  throw new Error(
    "No image storage configured. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env.local (free, no card required), or paste an image URL."
  );
}

export async function deleteStorageFileByUrl(url: string): Promise<void> {
  if (!isFirebaseConfigured || !storage) return;
  if (!url.startsWith("https://firebasestorage.googleapis.com")) return;
  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (err) {
    console.warn("Could not delete old storage file:", err);
  }
}
