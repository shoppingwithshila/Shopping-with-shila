import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BRAND_LOGO_PATH,
  DEFAULT_CATEGORY_NAMES,
  DEFAULT_SITE_SETTINGS,
  LIMITS,
  type BannerRecord,
  type CategoryRecord,
  type ProductRecord,
  type SiteSettingsRecord,
  type SubscriberRecord,
} from '../types/store';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  calcDiscountPercent,
  clampStringList,
  isValidEmail,
  makeSafeDocId,
  safeHttpsUrl,
  safeImageUrl,
  safeNavTarget,
  slugify,
} from './validation';

function mapDoc<T>(id: string, data: Record<string, unknown>): T {
  return { id, ...data } as T;
}

function normalizeSettings(raw: Partial<SiteSettingsRecord>): SiteSettingsRecord {
  const merged = { ...DEFAULT_SITE_SETTINGS, ...raw };
  const candidate = (merged.logoUrl || '').trim();
  const isPlaceholder =
    !candidate ||
    candidate.includes('YOUR_BLOG_HOSTED_LOGO_URL') ||
    candidate.includes('YOUR-SITE');
  return {
    ...merged,
    logoUrl: isPlaceholder ? BRAND_LOGO_PATH : candidate,
  };
}

export async function fetchPublicStoreData(): Promise<{
  products: ProductRecord[];
  categories: CategoryRecord[];
  banners: BannerRecord[];
  settings: SiteSettingsRecord;
}> {
  let products: ProductRecord[] = [];
  let categories: CategoryRecord[] = [];
  let banners: BannerRecord[] = [];
  let settings: SiteSettingsRecord = DEFAULT_SITE_SETTINGS;

  try {
    const pq = query(
      collection(db, 'products'),
      where('published', '==', true),
      limit(60)
    );
    const snap = await getDocs(pq);
    products = snap.docs.map((d) => mapDoc<ProductRecord>(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }

  try {
    const cq = query(
      collection(db, 'categories'),
      where('active', '==', true),
      limit(40)
    );
    const snap = await getDocs(cq);
    categories = snap.docs
      .map((d) => mapDoc<CategoryRecord>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }

  try {
    const bq = query(
      collection(db, 'banners'),
      where('active', '==', true),
      limit(20)
    );
    const snap = await getDocs(bq);
    banners = snap.docs
      .map((d) => mapDoc<BannerRecord>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'banners');
  }

  try {
    const sSnap = await getDoc(doc(db, 'settings', 'site'));
    if (sSnap.exists()) {
      settings = normalizeSettings(sSnap.data() as Partial<SiteSettingsRecord>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/site');
  }

  return { products, categories, banners, settings };
}

export async function fetchAdminDashboardData(): Promise<{
  products: ProductRecord[];
  categories: CategoryRecord[];
  banners: BannerRecord[];
  settings: SiteSettingsRecord;
  subscribers: SubscriberRecord[];
}> {
  let products: ProductRecord[] = [];
  let categories: CategoryRecord[] = [];
  let banners: BannerRecord[] = [];
  let subscribers: SubscriberRecord[] = [];
  let settings: SiteSettingsRecord = DEFAULT_SITE_SETTINGS;

  try {
    const snap = await getDocs(query(collection(db, 'products'), orderBy('updatedAt', 'desc'), limit(100)));
    products = snap.docs.map((d) => mapDoc<ProductRecord>(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    // Fallback without orderBy in case index isn't warm yet
    try {
      const snap = await getDocs(query(collection(db, 'products'), limit(100)));
      products = snap.docs.map((d) => mapDoc<ProductRecord>(d.id, d.data() as Record<string, unknown>));
    } catch (inner) {
      handleFirestoreError(inner, OperationType.LIST, 'products');
    }
    if (error && !products) throw error;
  }

  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(50)));
    categories = snap.docs
      .map((d) => mapDoc<CategoryRecord>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }

  try {
    const snap = await getDocs(query(collection(db, 'banners'), limit(30)));
    banners = snap.docs
      .map((d) => mapDoc<BannerRecord>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'banners');
  }

  try {
    const sSnap = await getDoc(doc(db, 'settings', 'site'));
    if (sSnap.exists()) {
      settings = normalizeSettings(sSnap.data() as Partial<SiteSettingsRecord>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/site');
  }

  try {
    const snap = await getDocs(query(collection(db, 'subscribers'), limit(100)));
    subscribers = snap.docs.map((d) =>
      mapDoc<SubscriberRecord>(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscribers');
  }

  return { products, categories, banners, settings, subscribers };
}

export async function saveProduct(
  input: Omit<ProductRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in required.');

  const safeAffiliate = safeHttpsUrl(input.affiliateUrl);
  if (!safeAffiliate) {
    throw new Error('Affiliate URL must be a valid https:// URL.');
  }

  const title = input.title.trim().slice(0, LIMITS.titleMax);
  if (title.length < 2) {
    throw new Error('Product title must be at least 2 characters.');
  }

  const originalPrice = Math.max(0, Math.min(10000000, Number(input.originalPrice) || 0));
  const discountedPrice = Math.max(0, Math.min(10000000, Number(input.discountedPrice) || 0));
  const discountPercent = calcDiscountPercent(originalPrice, discountedPrice);

  const sanitizedImages = clampStringList(
    input.images.map((img) => safeImageUrl(img)).filter(Boolean),
    LIMITS.imageMaxItems,
    1000
  );

  const payload = {
    title,
    slug: slugify(input.slug || title, LIMITS.slugMax),
    description: input.description.trim().slice(0, LIMITS.descriptionMax),
    specifications: clampStringList(input.specifications, LIMITS.specMaxItems, LIMITS.specMaxLen),
    images: sanitizedImages,
    imageAlt: (input.imageAlt || title).trim().slice(0, LIMITS.altMaxLen),
    colors: clampStringList(input.colors, LIMITS.colorMaxItems, LIMITS.colorMaxLen),
    originalPrice,
    discountedPrice,
    discountPercent,
    category: (input.category.trim() || "Women's Fashion").slice(0, 80),
    collection: input.collection,
    labels: clampStringList(input.labels, LIMITS.labelMaxItems, LIMITS.labelMaxLen),
    brand: input.brand.trim().slice(0, LIMITS.brandMaxLen),
    affiliateUrl: safeAffiliate.slice(0, LIMITS.urlMaxLen),
    availability: input.availability,
    seoTitle: input.seoTitle.trim().slice(0, LIMITS.seoTitleMax),
    seoDescription: input.seoDescription.trim().slice(0, LIMITS.seoDescMax),
    bloggerPostId: input.bloggerPostId.trim().slice(0, 100),
    bloggerPostUrl: safeHttpsUrl(input.bloggerPostUrl).slice(0, 500),
    published: Boolean(input.published),
  };

  if (existingId) {
    const path = `products/${existingId}`;
    try {
      await updateDoc(doc(db, 'products', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const id = makeSafeDocId('prod');
    const path = `products/${id}`;
    try {
      await setDoc(doc(db, 'products', id), {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategory(
  input: Omit<CategoryRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in required.');

  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) throw new Error('Category name must be at least 2 characters.');

  const payload = {
    name,
    slug: slugify(input.slug || name, 80),
    description: input.description.trim().slice(0, 300),
    iconKey: (input.iconKey.trim() || 'tag').slice(0, 40),
    sortOrder: Math.max(0, Math.min(1000, Number(input.sortOrder) || 0)),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
  };

  if (existingId) {
    try {
      await updateDoc(doc(db, 'categories', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `categories/${existingId}`);
    }
  } else {
    const id = makeSafeDocId('cat');
    try {
      await setDoc(doc(db, 'categories', id), {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `categories/${id}`);
    }
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function initializeDefaultCategories(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in required.');

  try {
    const batch = writeBatch(db);
    DEFAULT_CATEGORY_NAMES.forEach((cat) => {
      const ref = doc(db, 'categories', cat.slug);
      batch.set(ref, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        iconKey: cat.iconKey,
        sortOrder: cat.sortOrder,
        featured: cat.featured,
        active: true,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function saveBanner(
  input: Omit<BannerRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in required.');

  const title = input.title.trim().slice(0, 120);
  if (title.length < 2) throw new Error('Banner title must be at least 2 characters.');

  const payload = {
    title,
    subtitle: input.subtitle.trim().slice(0, 240),
    ctaLabel: input.ctaLabel.trim().slice(0, 40),
    targetUrl: safeNavTarget(input.targetUrl).slice(0, 1000),
    imageUrl: safeImageUrl(input.imageUrl).slice(0, 1000),
    placement: input.placement,
    sortOrder: Math.max(0, Math.min(100, Number(input.sortOrder) || 0)),
    active: Boolean(input.active),
  };

  if (existingId) {
    try {
      await updateDoc(doc(db, 'banners', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `banners/${existingId}`);
    }
  } else {
    const id = makeSafeDocId('bnr');
    try {
      await setDoc(doc(db, 'banners', id), {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `banners/${id}`);
    }
  }
}

export async function deleteBanner(bannerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${bannerId}`);
  }
}

export async function saveSiteSettings(
  input: Omit<SiteSettingsRecord, 'ownerId' | 'updatedAt'>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in required.');

  const ref = doc(db, 'settings', 'site');
  const payload = {
    siteName: (input.siteName.trim() || DEFAULT_SITE_SETTINGS.siteName).slice(0, 80),
    tagline: input.tagline.trim().slice(0, 120),
    logoUrl: safeImageUrl(input.logoUrl).slice(0, 1000),
    siteUrl: safeHttpsUrl(input.siteUrl).slice(0, 500),
    seoTitle: input.seoTitle.trim().slice(0, LIMITS.seoTitleMax),
    seoDescription: input.seoDescription.trim().slice(0, LIMITS.seoDescMax),
    affiliateDisclosure: input.affiliateDisclosure.trim().slice(0, LIMITS.disclosureMax),
    bloggerBlogId: input.bloggerBlogId.trim().slice(0, 100),
    bloggerBlogUrl: safeHttpsUrl(input.bloggerBlogUrl).slice(0, 500),
    contactEmail: input.contactEmail.trim().slice(0, 120),
    featuredBrands: clampStringList(input.featuredBrands, LIMITS.featuredBrandsMax, 80),
    robotsMeta: (input.robotsMeta.trim() || 'index, follow').slice(0, 80),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

export async function subscribeNewsletter(email: string, source: string = 'storefront_footer'): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!isValidEmail(normalized)) {
    throw new Error('Please enter a valid email address.');
  }

  const id = makeSafeDocId('sub');
  try {
    await setDoc(doc(db, 'subscribers', id), {
      email: normalized,
      source: source.slice(0, 60),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `subscribers/${id}`);
  }
}

export async function deleteSubscriber(subscriberId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subscribers', subscriberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subscribers/${subscriberId}`);
  }
}
