import { OptimizedImageResult } from './imageUtils';
import { REPORTM_STORAGE_KEYS } from './storageKeys';

export interface UserGalleryImage {
  id: string;
  name: string;
  originalName: string;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  format: string;
  originalSizeBytes: number;
  optimizedSizeBytes: number;
  createdAt: number;
}

// IndexedDB name retained so existing users' uploaded gallery images remain accessible.
const DB_NAME = 'slideos_user_gallery_db';
const DB_VERSION = 1;
const STORE_NAME = 'user_images';
const FALLBACK_KEY = REPORTM_STORAGE_KEYS.USER_GALLERY_FALLBACK;

/**
 * Open or create the IndexedDB database
 */
const openDatabase = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open gallery database'));
  });
};

/**
 * Fallback to localStorage if IndexedDB is blocked (e.g. strict incognito)
 */
const getFallbackImages = (): UserGalleryImage[] => {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveFallbackImages = (images: UserGalleryImage[]): void => {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(images));
  } catch (e) {
    console.warn('localStorage fallback gallery quota exceeded:', e);
  }
};

/**
 * Retrieves all user gallery images, sorted newest first
 */
export const getUserGalleryImages = async (): Promise<UserGalleryImage[]> => {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const images: UserGalleryImage[] = request.result || [];
        images.sort((a, b) => b.createdAt - a.createdAt);
        resolve(images);
      };

      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    // Graceful fallback to localStorage
    const images = getFallbackImages();
    images.sort((a, b) => b.createdAt - a.createdAt);
    return images;
  }
};

/**
 * Saves a single optimized image into the user gallery
 */
export const saveUserGalleryImage = async (
  item: OptimizedImageResult | UserGalleryImage
): Promise<UserGalleryImage> => {
  const imageRecord: UserGalleryImage = {
    id: item.id,
    name: item.name,
    originalName: item.originalName,
    dataUrl: item.dataUrl,
    thumbUrl: item.thumbUrl,
    width: item.width,
    height: item.height,
    format: item.format,
    originalSizeBytes: item.originalSizeBytes,
    optimizedSizeBytes: item.optimizedSizeBytes,
    createdAt: item.createdAt || Date.now()
  };

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(imageRecord);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    const images = getFallbackImages();
    const existingIdx = images.findIndex(img => img.id === imageRecord.id);
    if (existingIdx >= 0) {
      images[existingIdx] = imageRecord;
    } else {
      images.unshift(imageRecord);
    }
    saveFallbackImages(images);
  }

  return imageRecord;
};

/**
 * Saves multiple images in batch
 */
export const saveMultipleUserGalleryImages = async (
  items: (OptimizedImageResult | UserGalleryImage)[]
): Promise<UserGalleryImage[]> => {
  const saved: UserGalleryImage[] = [];
  for (const item of items) {
    const res = await saveUserGalleryImage(item);
    saved.push(res);
  }
  return saved;
};

/**
 * Deletes an image from the user gallery by ID
 */
export const deleteUserGalleryImage = async (id: string): Promise<void> => {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    const images = getFallbackImages().filter(img => img.id !== id);
    saveFallbackImages(images);
  }
};

/**
 * Clears all user gallery images
 */
export const clearUserGallery = async (): Promise<void> => {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    try {
      localStorage.removeItem(FALLBACK_KEY);
    } catch {}
  }
};
