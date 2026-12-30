export const ADMIN_EMAIL = 'shoppingwithshila@gmail.com';
export const BRAND_NAME = 'Shopping With Shila';
export const BRAND_TAGLINE = 'Your Style Destination';
export const BRAND_LOGO_PATH =
  '/assets/aistudio/592394467_122106638757103549_1448288558579323577_n_e0fd8df0.jpg';
export const BLOGGER_SCOPE = 'https://www.googleapis.com/auth/blogger';
export const DEFAULT_BLOGGER_ADMIN_URL = 'https://www.blogger.com/';
export const ADMIN_PANEL_URL =
  'https://ais-pre-dzauwn5ehh4khjuwbbssq3-308389225107.asia-northeast1.run.app';

export const COLLECTION_OPTIONS = [
  'Standard',
  'Flash Deals',
  'Trending Products',
  'Best Selling',
  'New Arrivals',
] as const;

export const AVAILABILITY_OPTIONS = [
  'In Stock',
  'Limited Stock',
  'Out of Stock',
  'Check on Daraz',
] as const;

export type ProductCollection = (typeof COLLECTION_OPTIONS)[number];
export type AvailabilityStatus = (typeof AVAILABILITY_OPTIONS)[number];
export type BannerPlacement = 'hero' | 'promo_strip' | 'section_banner';
export type AppView = 'storefront' | 'admin' | 'theme';

export const LIMITS = {
  titleMax: 160,
  slugMax: 160,
  descriptionMax: 5000,
  specMaxItems: 30,
  specMaxLen: 300,
  imageMaxItems: 10,
  urlMaxLen: 2000,
  altMaxLen: 200,
  colorMaxItems: 15,
  colorMaxLen: 60,
  labelMaxItems: 15,
  labelMaxLen: 60,
  brandMaxLen: 100,
  seoTitleMax: 120,
  seoDescMax: 300,
  disclosureMax: 1000,
  featuredBrandsMax: 24,
  emailMax: 160,
} as const;

export const DEFAULT_CATEGORY_NAMES = [
  { name: "Women's Fashion", slug: 'womens-fashion', description: 'Sarees, kurtis, modest wear, bags, and footwear', iconKey: 'shirt', sortOrder: 1, featured: true },
  { name: "Men's Fashion", slug: 'mens-fashion', description: 'Panjabis, shirts, polos, denim, and accessories', iconKey: 'briefcase', sortOrder: 2, featured: true },
  { name: 'Electronics', slug: 'electronics', description: 'Audio gear, smart gadgets, chargers, and accessories', iconKey: 'smartphone', sortOrder: 3, featured: true },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', description: 'Skincare, haircare, fragrances, and makeup', iconKey: 'heart', sortOrder: 4, featured: true },
  { name: 'Home & Living', slug: 'home-living', description: 'Kitchen tools, bedding, organizers, and decor', iconKey: 'home', sortOrder: 5, featured: true },
  { name: 'Baby & Kids', slug: 'baby-kids', description: 'Clothing, toys, feeding gear, and baby care', iconKey: 'baby', sortOrder: 6, featured: true },
  { name: 'Pet Supplies', slug: 'pet-supplies', description: 'Food, grooming, beds, and toys for pets', iconKey: 'paw', sortOrder: 7, featured: true },
] as const;

export interface ProductRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  specifications: string[];
  images: string[];
  imageAlt: string;
  colors: string[];
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  category: string;
  collection: ProductCollection;
  labels: string[];
  brand: string;
  affiliateUrl: string;
  availability: AvailabilityStatus;
  seoTitle: string;
  seoDescription: string;
  bloggerPostId: string;
  bloggerPostUrl: string;
  published: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconKey: string;
  sortOrder: number;
  featured: boolean;
  active: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BannerRecord {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetUrl: string;
  imageUrl: string;
  placement: BannerPlacement;
  sortOrder: number;
  active: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettingsRecord {
  siteName: string;
  tagline: string;
  logoUrl: string;
  siteUrl: string;
  seoTitle: string;
  seoDescription: string;
  affiliateDisclosure: string;
  bloggerBlogId: string;
  bloggerBlogUrl: string;
  contactEmail: string;
  featuredBrands: string[];
  robotsMeta: string;
  ownerId: string;
  updatedAt?: unknown;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  source: string;
  createdAt?: unknown;
}

export interface BloggerBlog {
  id: string;
  name: string;
  url: string;
  description?: string;
  posts?: { totalItems?: number };
}

export interface BloggerPost {
  id: string;
  title: string;
  url?: string;
  content?: string;
  published?: string;
  updated?: string;
  labels?: string[];
  status?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  siteName: BRAND_NAME,
  tagline: BRAND_TAGLINE,
  logoUrl: BRAND_LOGO_PATH,
  siteUrl: '',
  seoTitle: 'Shopping With Shila – Your Style Destination in Bangladesh',
  seoDescription:
    'Discover curated Daraz Bangladesh fashion, electronics, beauty, home living, baby essentials, and pet supplies at Shopping With Shila. Prices in BDT (৳).',
  affiliateDisclosure:
    'Affiliate Disclosure: Shopping With Shila participates in the Daraz Bangladesh affiliate program. When you click a "Buy Now" link and complete a purchase on Daraz, we may earn a small commission at no extra cost to you. Prices and availability are verified on Daraz at checkout.',
  bloggerBlogId: '',
  bloggerBlogUrl: '',
  contactEmail: ADMIN_EMAIL,
  featuredBrands: [],
  robotsMeta: 'index, follow',
  ownerId: '',
};
