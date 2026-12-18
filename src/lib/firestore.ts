import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  where,
} from "firebase/firestore";
import { User } from "firebase/auth";
import { db, isFirebaseConfigured } from "./firebase";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHOP_SETTINGS,
  SAMPLE_PRODUCTS,
} from "./constants";
import {
  CategoryItem,
  EnquiryLog,
  JewelleryProduct,
  ShopSettings,
  StockStatus,
} from "@/types/jewellery";

const PRODUCTS_COL = "products";
const CATEGORIES_COL = "categories";
const SETTINGS_DOC = "shopSettings/default";
const ADMIN_USERS_COL = "adminUsers";
const ENQUIRIES_COL = "enquiries";

const CACHE_TTL_MS = 60_000;
let settingsCache: { data: ShopSettings; ts: number } | null = null;
let categoriesCache: { data: CategoryItem[]; ts: number } | null = null;

export async function fetchShopSettings(): Promise<ShopSettings> {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_SHOP_SETTINGS;
  }
  if (settingsCache && Date.now() - settingsCache.ts < CACHE_TTL_MS) {
    return settingsCache.data;
  }
  try {
    const snap = await getDoc(doc(db, "shopSettings", "default"));
    const raw = snap.exists() ? (snap.data() as Partial<ShopSettings>) : {};
    const data: ShopSettings = {
      ...DEFAULT_SHOP_SETTINGS,
      ...raw,
      shopName: raw.shopName?.trim() || DEFAULT_SHOP_SETTINGS.shopName,
      ownerName: raw.ownerName?.trim() || DEFAULT_SHOP_SETTINGS.ownerName,
      whatsappNumber:
        raw.whatsappNumber?.trim() || DEFAULT_SHOP_SETTINGS.whatsappNumber,
      address: raw.address?.trim() || DEFAULT_SHOP_SETTINGS.address,
      openingHours:
        raw.openingHours?.trim() || DEFAULT_SHOP_SETTINGS.openingHours,
      googleMapsUrl:
        raw.googleMapsUrl?.trim().startsWith("http")
          ? raw.googleMapsUrl.trim()
          : DEFAULT_SHOP_SETTINGS.googleMapsUrl,
      logoUrl:
        raw.logoUrl?.trim() && raw.logoUrl.trim() !== "/images/logo-ln.jpg"
          ? raw.logoUrl.trim()
          : DEFAULT_SHOP_SETTINGS.logoUrl,
    };
    settingsCache = { data, ts: Date.now() };
    return data;
  } catch (err) {
    console.warn("Could not fetch shop settings, using defaults:", err);
    return DEFAULT_SHOP_SETTINGS;
  }
}

export async function saveShopSettings(settings: ShopSettings): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* env variables.");
  }
  await setDoc(doc(db, "shopSettings", "default"), settings, { merge: true });
  settingsCache = { data: settings, ts: Date.now() };
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_CATEGORIES;
  }
  if (categoriesCache && Date.now() - categoriesCache.ts < CACHE_TTL_MS) {
    return categoriesCache.data;
  }
  try {
    const q = query(collection(db, CATEGORIES_COL), orderBy("order", "asc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_CATEGORIES;
    }
    const data = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CategoryItem, "id">),
    }));
    categoriesCache = { data, ts: Date.now() };
    return data;
  } catch (err) {
    console.warn("Could not fetch categories, using defaults:", err);
    return DEFAULT_CATEGORIES;
  }
}

export async function restoreDefaultCategories(): Promise<number> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const existingSnap = await getDocs(collection(db, CATEGORIES_COL));
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));
  let added = 0;

  for (const cat of DEFAULT_CATEGORIES) {
    if (!existingIds.has(cat.id)) {
      const { id, ...rest } = cat;
      await setDoc(doc(db, CATEGORIES_COL, id), rest);
      added++;
    }
  }
  categoriesCache = null;
  return added;
}

export async function saveCategory(
  category: Omit<CategoryItem, "id">,
  id?: string
): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  // If Firestore categories is currently empty, seed defaults first so they aren't lost
  const existingSnap = await getDocs(query(collection(db, CATEGORIES_COL), limit(1)));
  if (existingSnap.empty) {
    for (const defCat of DEFAULT_CATEGORIES) {
      const { id: defId, ...rest } = defCat;
      await setDoc(doc(db, CATEGORIES_COL, defId), rest);
    }
  }

  categoriesCache = null;
  if (id) {
    await setDoc(doc(db, CATEGORIES_COL, id), category, { merge: true });
    return id;
  }
  const slugId =
    category.slug ||
    category.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  await setDoc(doc(db, CATEGORIES_COL, slugId), category);
  return slugId;
}

export async function deleteCategory(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  categoriesCache = null;
  await deleteDoc(doc(db, CATEGORIES_COL, id));
}

export interface ProductsResult {
  products: JewelleryProduct[];
  isSampleData: boolean;
}

export async function fetchProducts(includeAllForAdmin = false): Promise<ProductsResult> {
  if (!isFirebaseConfigured || !db) {
    return {
      products: SAMPLE_PRODUCTS,
      isSampleData: true,
    };
  }
  try {
    const q = query(collection(db, PRODUCTS_COL), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (snap.empty) {
      return {
        products: includeAllForAdmin ? [] : SAMPLE_PRODUCTS,
        isSampleData: !includeAllForAdmin,
      };
    }
    const items: JewelleryProduct[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<JewelleryProduct, "id">),
    }));
    return { products: items, isSampleData: false };
  } catch (err) {
    console.warn("Could not fetch products from Firestore, using sample catalogue:", err);
    return {
      products: includeAllForAdmin ? [] : SAMPLE_PRODUCTS,
      isSampleData: !includeAllForAdmin,
    };
  }
}

export async function fetchProductById(id: string): Promise<JewelleryProduct | null> {
  if (id.startsWith("sample-")) {
    return SAMPLE_PRODUCTS.find((p) => p.id === id) ?? null;
  }
  if (!isFirebaseConfigured || !db) {
    return SAMPLE_PRODUCTS.find((p) => p.id === id) ?? null;
  }
  try {
    const snap = await getDoc(doc(db, PRODUCTS_COL, id));
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<JewelleryProduct, "id">) };
    }
    return null;
  } catch (err) {
    console.warn("Error fetching product by ID:", err);
    return SAMPLE_PRODUCTS.find((p) => p.id === id) ?? null;
  }
}

async function assertUniqueProductCode(
  productCode: string,
  excludeId?: string
): Promise<void> {
  if (!db) return;
  const normalized = productCode.trim().toUpperCase();
  const q = query(
    collection(db, PRODUCTS_COL),
    where("productCode", "==", normalized),
    limit(2)
  );
  const snap = await getDocs(q);
  const conflict = snap.docs.find((d) => d.id !== excludeId);
  if (conflict) {
    throw new Error(
      `Product code "${normalized}" is already in use. Please choose a unique product code.`
    );
  }
}

export async function createProduct(
  product: Omit<JewelleryProduct, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await assertUniqueProductCode(product.productCode);
  const now = Date.now();
  const docRef = await addDoc(collection(db, PRODUCTS_COL), {
    ...product,
    productCode: product.productCode.trim().toUpperCase(),
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<JewelleryProduct, "id" | "createdAt">>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  if (updates.productCode) {
    await assertUniqueProductCode(updates.productCode, id);
  }
  await updateDoc(doc(db, PRODUCTS_COL, id), {
    ...updates,
    ...(updates.productCode
      ? { productCode: updates.productCode.trim().toUpperCase() }
      : {}),
    updatedAt: Date.now(),
  });
}

export async function updateProductStatus(id: string, status: StockStatus): Promise<void> {
  return updateProduct(id, { status });
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await deleteDoc(doc(db, PRODUCTS_COL, id));
}

export async function seedSampleProducts(): Promise<number> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  let count = 0;
  for (const sample of SAMPLE_PRODUCTS) {
    const rest = { ...sample } as Record<string, unknown>;
    delete rest.id;
    await addDoc(collection(db, PRODUCTS_COL), {
      ...rest,
      isSample: true,
      createdAt: Date.now() - count * 1000,
      updatedAt: Date.now(),
    });
    count++;
  }
  return count;
}

export async function clearSampleProducts(): Promise<number> {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  const q = query(collection(db, PRODUCTS_COL), where("isSample", "==", true));
  const snap = await getDocs(q);
  let deleted = 0;
  for (const d of snap.docs) {
    await deleteDoc(doc(db, PRODUCTS_COL, d.id));
    deleted++;
  }
  return deleted;
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !isFirebaseConfigured || !db) return false;
  try {
    const tokenResult = await user.getIdTokenResult(true);
    if (tokenResult.claims?.admin === true) {
      return true;
    }
    const adminDoc = await getDoc(doc(db, ADMIN_USERS_COL, user.uid));
    if (adminDoc.exists() && adminDoc.data()?.active === true) {
      return true;
    }
    return false;
  } catch (err) {
    console.warn("Admin verification error:", err);
    return false;
  }
}

export async function logEnquiryClick(entry: Omit<EnquiryLog, "id" | "createdAt">): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await addDoc(collection(db, ENQUIRIES_COL), {
      ...entry,
      createdAt: Date.now(),
    });
  } catch {
    // Non-blocking analytics log
  }
}

export async function fetchEnquiries(maxItems = 50): Promise<EnquiryLog[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(
      collection(db, ENQUIRIES_COL),
      orderBy("createdAt", "desc"),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryLog, "id">),
    }));
  } catch {
    return [];
  }
}

export { SETTINGS_DOC };
