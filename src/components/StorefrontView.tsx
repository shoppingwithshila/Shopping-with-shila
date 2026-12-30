import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  BRAND_LOGO_PATH,
  BRAND_NAME,
  BRAND_TAGLINE,
  DEFAULT_CATEGORY_NAMES,
  type BannerRecord,
  type CategoryRecord,
  type ProductRecord,
  type SiteSettingsRecord,
} from '../types/store';
import { formatBdt, isValidEmail, safeHttpsUrl, safeNavTarget } from '../lib/validation';
import { subscribeNewsletter } from '../lib/storeService';
import { CategoryIcon, LogoMark, SafeProductImage } from './BrandPrimitives';
import { ProductDetailModal } from './ProductDetailModal';

const COLLECTION_TABS = [
  'All',
  'Flash Deals',
  'Trending Products',
  'Best Selling',
  'New Arrivals',
] as const;

const SAVED_ITEMS_KEY = 'sws_saved_product_ids';

const SHOWCASE_COLLECTIONS = [
  {
    key: 'men',
    label: 'MEN COLLECTION',
    category: "Men's Fashion",
    iconKey: 'briefcase',
    gradient: 'from-[#DCE3EA] via-[#EEF2F6] to-[#CFD8E3]',
    accentText: 'text-[#2F435C]',
  },
  {
    key: 'women',
    label: 'WOMEN COLLECTION',
    category: "Women's Fashion",
    iconKey: 'shirt',
    gradient: 'from-[#F6E3E8] via-[#FBF1F3] to-[#ECCED6]',
    accentText: 'text-[#8C4154]',
  },
  {
    key: 'electronics',
    label: 'ELECTRONICS',
    category: 'Electronics',
    iconKey: 'smartphone',
    gradient: 'from-[#E5E8EC] via-[#F3F5F7] to-[#D4DAE2]',
    accentText: 'text-[#333333]',
  },
  {
    key: 'home',
    label: 'HOME & LIVING',
    category: 'Home & Living',
    iconKey: 'home',
    gradient: 'from-[#F4EBDD] via-[#FBF7F0] to-[#E8DAC2]',
    accentText: 'text-[#7A5D1F]',
  },
] as const;

export function StorefrontView({
  products,
  categories,
  banners,
  settings,
  loading,
  isAdmin,
  onOpenAdmin,
  onOpenTheme,
}: {
  products: ProductRecord[];
  categories: CategoryRecord[];
  banners: BannerRecord[];
  settings: SiteSettingsRecord;
  loading: boolean;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onOpenTheme: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeCollection, setActiveCollection] = useState<string>('All');
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_ITEMS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'idle' | 'busy' | 'success' | 'error';
    text: string;
  }>({ type: 'idle', text: '' });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage failures
    }
  }, [savedIds]);

  const displayCategories = useMemo(() => {
    if (categories.length > 0) return categories;
    return DEFAULT_CATEGORY_NAMES.map((c) => ({
      ...c,
      id: c.slug,
      active: true,
      ownerId: '',
    }));
  }, [categories]);

  const heroBanner = useMemo(
    () => banners.find((b) => b.placement === 'hero' && b.active) ?? null,
    [banners]
  );

  const promoBanners = useMemo(
    () => banners.filter((b) => b.placement !== 'hero' && b.active),
    [banners]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (activeCollection !== 'All' && p.collection !== activeCollection) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.labels.some((lbl) => lbl.toLowerCase().includes(q))
      );
    });
  }, [products, activeCategory, activeCollection, searchQuery]);

  const quickSearchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const savedProducts = useMemo(
    () => products.filter((p) => savedIds.includes(p.id)),
    [products, savedIds]
  );

  const toggleSaved = (productId: string) => {
    setSavedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleCategoryPick = (catName: string) => {
    setActiveCategory(catName);
    setActiveCollection('All');
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      setNewsletterStatus({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    setNewsletterStatus({ type: 'busy', text: 'Subscribing...' });
    try {
      await subscribeNewsletter(newsletterEmail, 'storefront_footer');
      setNewsletterEmail('');
      setNewsletterStatus({
        type: 'success',
        text: 'Thank you for subscribing to Shopping With Shila updates.',
      });
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save subscription right now.',
      });
    }
  };

  const heroTarget = heroBanner?.targetUrl ? safeNavTarget(heroBanner.targetUrl) : '';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#222222]">
      {/* Row 3: White Utility Search Bar + Orange CATEGORIES Bar + Saved & Admin */}
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6 py-3 lg:py-0 lg:h-16">
            {/* Orange CATEGORIES header matching left sidebar width */}
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className="lg:w-[250px] lg:h-12 px-4 py-3 bg-[#E97D15] hover:bg-[#CF6A09] text-white flex items-center justify-between text-xs font-bold tracking-wider uppercase transition-colors shrink-0 cursor-pointer"
              aria-expanded={categoriesOpen}
            >
              <span className="flex items-center gap-2.5">
                <Menu className="w-4 h-4" />
                CATEGORIES
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {/* Centered Rectangular Search Input + Orange SEARCH Button */}
            <div className="relative flex-1 max-w-2xl">
              <div className="flex h-11 border border-[#D4D4D4] focus-within:border-[#E97D15] bg-white">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Products"
                  aria-label="Search Products"
                  className="flex-1 px-4 text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none bg-transparent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="px-2.5 text-[#777777] hover:text-[#222222] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="px-6 bg-[#E97D15] hover:bg-[#CF6A09] text-white text-xs font-bold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>

              {quickSearchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full bg-white border border-[#D4D4D4] border-t-0 shadow-lg z-30">
                  {quickSearchMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#FFF3E6] border-b border-[#EAEAEA] last:border-b-0 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#222222] truncate">{item.title}</p>
                        <p className="text-xs text-[#666666]">{item.category}</p>
                      </div>
                      <span className="text-sm font-bold text-[#E97D15] tabular-nums shrink-0">
                        {formatBdt(item.discountedPrice)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Saved List (Cart-style counter) + Account Icon */}
            <div className="flex items-center justify-end gap-5 shrink-0">
              <button
                type="button"
                onClick={() => setSavedDrawerOpen(true)}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#333333] hover:text-[#E97D15] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-4 h-4 text-[#E97D15]" />
                <span className="tabular-nums">Saved ( {savedProducts.length} )</span>
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label={isAdmin ? 'Open Admin Dashboard' : 'Admin Sign In'}
                title={isAdmin ? 'Admin Dashboard' : 'Admin Login'}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#E97D15] hover:bg-[#FFF3E6] transition-colors cursor-pointer"
              >
                <UserIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Full-Width Orange Hero Band with Attached Vertical Left Categories List */}
      <section className="relative bg-gradient-to-r from-[#E67B11] via-[#EE8819] to-[#F39620] overflow-hidden">
        {/* Subtle translucent circle backdrop matching Classic Ecommerce hero */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute right-[-60px] top-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-white/12 pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="flex flex-col lg:flex-row items-stretch">
            {/* Attached Vertical White Categories Menu */}
            {categoriesOpen && (
              <aside className="lg:w-[250px] bg-white border-x border-b border-[#E5E5E5] shrink-0 lg:mb-6 shadow-sm z-10">
                <ul className="divide-y divide-[#EAEAEA]">
                  {displayCategories.map((cat) => {
                    const isSelected = activeCategory === cat.name;
                    return (
                      <li key={cat.id}>
                        <button
                          type="button"
                          onClick={() => handleCategoryPick(isSelected ? 'All' : cat.name)}
                          className={`w-full text-left px-5 py-3.5 text-xs font-semibold tracking-wider uppercase transition-colors flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-[#FFF3E6] text-[#CF6A09]'
                              : 'text-[#333333] hover:bg-[#FFF8F0] hover:text-[#E97D15]'
                          }`}
                        >
                          <span className="truncate">{cat.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>
            )}

            {/* Bold Orange Hero Content */}
            <div className="flex-1 py-10 lg:py-14 lg:pl-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 text-center md:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/90 mb-3">
                  {settings.tagline || BRAND_TAGLINE} · BDT (৳)
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold text-white leading-[1.08] tracking-wide text-balance mb-6">
                  {heroBanner?.title || 'Curated Daraz Deals for Every Home in Bangladesh'}
                </h1>
                {heroBanner?.subtitle && (
                  <p className="text-sm sm:text-base text-white/90 max-w-lg mb-6 mx-auto md:mx-0">
                    {heroBanner.subtitle}
                  </p>
                )}
                {heroTarget ? (
                  <a
                    href={heroTarget}
                    target={heroTarget.startsWith('https://') ? '_blank' : undefined}
                    rel={heroTarget.startsWith('https://') ? 'sponsored nofollow noopener' : undefined}
                    className="inline-block px-8 py-3 bg-[#333333] hover:bg-[#1F1F1F] text-white text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    {heroBanner?.ctaLabel || 'SHOP NOW'}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="inline-block px-8 py-3 bg-[#333333] hover:bg-[#1F1F1F] text-white text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
                  >
                    SHOP NOW
                  </button>
                )}
              </div>

              {/* Right Hero Focal Visual: Uploaded Logo (or Active Hero Banner Photo) */}
              <div className="md:col-span-5 flex justify-center md:justify-end">
                {heroBanner?.imageUrl ? (
                  <div className="w-full max-w-[340px] aspect-[4/3] overflow-hidden border-4 border-white shadow-xl bg-white">
                    <SafeProductImage
                      src={heroBanner.imageUrl}
                      alt={heroBanner.title}
                      titleFallback={heroBanner.title}
                    />
                  </div>
                ) : (
                  <div className="p-2 rounded-full bg-white shadow-2xl border-4 border-[#C6AC66]/80">
                    <LogoMark
                      src={settings.logoUrl || BRAND_LOGO_PATH}
                      sizeClass="w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 5: 4-Column Collection Showcase Strip with Vertical Left Labels */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SHOWCASE_COLLECTIONS.map((col) => {
            const firstProdImg = products.find(
              (p) => p.category === col.category && p.images[0]
            )?.images[0];
            const isSelected = activeCategory === col.category;

            return (
              <button
                key={col.key}
                type="button"
                onClick={() => handleCategoryPick(isSelected ? 'All' : col.category)}
                className={`group relative aspect-[4/3] sm:aspect-square overflow-hidden text-left border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#E97D15] ring-2 ring-[#E97D15]/40'
                    : 'border-[#E5E5E5] hover:border-[#E97D15]'
                }`}
              >
                {firstProdImg ? (
                  <SafeProductImage
                    src={firstProdImg}
                    alt={col.label}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div
                    className={`w-full h-full bg-gradient-to-br ${col.gradient} flex flex-col items-center justify-center pl-12 pr-6 text-center transition-transform duration-300 group-hover:scale-[1.02]`}
                  >
                    <div className="w-16 h-16 rounded-full bg-white/85 flex items-center justify-center mb-3 shadow-sm">
                      <CategoryIcon iconKey={col.iconKey} className={`w-7 h-7 ${col.accentText}`} />
                    </div>
                    <p className={`font-display text-xl font-bold uppercase tracking-wide ${col.accentText}`}>
                      {col.category}
                    </p>
                    <p className="text-[11px] text-[#555555] mt-1">Explore on Daraz</p>
                  </div>
                )}

                {/* Iconic Vertical Left White Label Bar */}
                <div className="absolute left-0 top-5 bottom-0 w-10 bg-white flex items-center justify-center py-3 shadow-sm">
                  <span className="writing-vertical font-display text-sm font-bold tracking-widest uppercase text-[#333333] group-hover:text-[#E97D15] transition-colors whitespace-nowrap">
                    {col.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Secondary Promo Banners (when configured by admin) */}
      {promoBanners.length > 0 && (
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {promoBanners.slice(0, 2).map((b) => {
              const target = safeNavTarget(b.targetUrl);
              return (
                <div
                  key={b.id}
                  className="bg-[#F7F7F7] border border-[#E5E5E5] p-5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-display text-xl font-bold uppercase text-[#222222] truncate">
                      {b.title}
                    </p>
                    <p className="text-xs text-[#5C5C5C] line-clamp-2 mt-0.5">{b.subtitle}</p>
                  </div>
                  {target && (
                    <a
                      href={target}
                      target={target.startsWith('https://') ? '_blank' : undefined}
                      rel={target.startsWith('https://') ? 'sponsored nofollow noopener' : undefined}
                      className="px-4 py-2 bg-[#E97D15] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#CF6A09] whitespace-nowrap shrink-0"
                    >
                      {b.ctaLabel || 'View'}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Row 6: Main Product Catalog */}
      <section
        id="catalog-section"
        className="bg-[#F4F4F4] border-t border-[#E5E5E5] py-12 flex-1"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b-2 border-[#333333] pb-3 mb-7">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-[#222222]">
                {activeCategory === 'All' ? 'Featured Products & Deals' : activeCategory}
              </h2>
              <p className="text-xs text-[#5C5C5C] mt-1">
                Verified Daraz Bangladesh affiliate products in BDT (৳). Zero fabricated prices or reviews.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {COLLECTION_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCollection(tab)}
                  className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCollection === tab
                      ? 'bg-[#E97D15] text-white'
                      : 'bg-white text-[#333333] border border-[#E0E0E0] hover:border-[#E97D15]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white border border-[#E5E5E5] animate-pulse">
                  <div className="aspect-[4/3] bg-[#EAEAEA]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 bg-[#E5E5E5] w-1/3" />
                    <div className="h-4 bg-[#E5E5E5] w-5/6" />
                    <div className="h-5 bg-[#E5E5E5] w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E5E5E5] p-10 text-center">
              <LogoMark
                src={settings.logoUrl || BRAND_LOGO_PATH}
                sizeClass="w-16 h-16 mx-auto mb-4"
              />
              <h3 className="font-display text-2xl font-bold uppercase text-[#222222] mb-2">
                {products.length === 0
                  ? 'Ready for Your Live Product Catalog'
                  : 'No Matching Products Found'}
              </h3>
              <p className="text-sm text-[#5C5C5C] max-w-lg mx-auto mb-6 leading-relaxed">
                {products.length === 0
                  ? 'Shopping With Shila never shows fake prices, ratings, or reviews. Sign in to the Admin Dashboard to add genuine Daraz Bangladesh affiliate listings or import posts from your Google Blogger account.'
                  : 'Try another keyword, clear your category filter, or switch collection tabs.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {products.length === 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="px-6 py-2.5 bg-[#E97D15] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#CF6A09] transition-colors cursor-pointer"
                    >
                      Open Admin Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={onOpenTheme}
                      className="px-6 py-2.5 bg-[#333333] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#1F1F1F] transition-colors cursor-pointer"
                    >
                      Download Blogger XML Theme
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('All');
                      setActiveCollection('All');
                    }}
                    className="px-6 py-2.5 bg-[#333333] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#1F1F1F] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProducts.map((product) => {
                const safeAff = safeHttpsUrl(product.affiliateUrl);
                const isSaved = savedIds.includes(product.id);
                return (
                  <article
                    key={product.id}
                    className="bg-white border border-[#E5E5E5] flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#F7F7F7] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="w-full h-full block cursor-pointer"
                      >
                        <SafeProductImage
                          src={product.images[0]}
                          alt={product.imageAlt || product.title}
                          titleFallback={product.title}
                        />
                      </button>
                      {product.discountPercent > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#E97D15] text-white text-[11px] font-bold tabular-nums">
                          -{product.discountPercent}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSaved(product.id)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save product'}
                        className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-[#E97D15] border-[#E97D15] text-white'
                            : 'bg-white/95 border-[#E0E0E0] text-[#555555] hover:text-[#E97D15]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-[11px] uppercase tracking-wide text-[#666666] mb-1 truncate">
                        {product.category}
                        {product.availability !== 'Check on Daraz'
                          ? ` · ${product.availability}`
                          : ''}
                      </p>
                      <h3 className="text-sm font-semibold text-[#222222] leading-snug line-clamp-2 mb-3">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left hover:text-[#E97D15] transition-colors cursor-pointer"
                        >
                          {product.title}
                        </button>
                      </h3>

                      <div className="flex items-baseline gap-2 mb-4 tabular-nums">
                        <span className="text-base font-bold text-[#E97D15]">
                          {formatBdt(product.discountedPrice)}
                        </span>
                        {product.originalPrice > product.discountedPrice &&
                          product.discountedPrice > 0 && (
                            <span className="text-xs text-[#777777] line-through">
                              {formatBdt(product.originalPrice)}
                            </span>
                          )}
                      </div>

                      <div className="mt-auto grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="px-3 py-2 border border-[#333333] text-xs font-semibold uppercase tracking-wide text-[#333333] hover:bg-[#333333] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Details
                        </button>
                        {safeAff ? (
                          <a
                            href={safeAff}
                            target="_blank"
                            rel="sponsored nofollow noopener"
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-[#E97D15] text-white text-xs font-semibold uppercase tracking-wide hover:bg-[#CF6A09] transition-colors whitespace-nowrap"
                          >
                            Buy Now
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="px-3 py-2 bg-[#EAEAEA] text-[#555555] text-xs font-medium cursor-pointer"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Featured Brands (only when configured by admin) */}
          {settings.featuredBrands.length > 0 && (
            <div className="mt-12 pt-8 border-t border-[#DCDCDC]">
              <h2 className="font-display text-2xl font-bold uppercase text-[#222222] mb-4">
                Featured Brands
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {settings.featuredBrands.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => {
                      setSearchQuery(brand);
                      scrollToCatalog();
                    }}
                    className="bg-white border border-[#E0E0E0] px-4 py-3 text-sm font-semibold text-[#333333] hover:border-[#E97D15] hover:text-[#E97D15] transition-colors truncate cursor-pointer"
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Affiliate Disclosure */}
          <div className="mt-10 bg-white border border-[#E5E5E5] px-5 py-4 text-xs text-[#5C5C5C] leading-relaxed">
            {settings.affiliateDisclosure}
          </div>
        </div>
      </section>

      {/* Newsletter Strip */}
      <section className="bg-[#E97D15] text-white py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide mb-1.5">
            Subscribe for Fresh Daraz Deals
          </h2>
          <p className="text-xs sm:text-sm text-white/90 mb-5">
            Get curated Shopping With Shila updates straight to your inbox.
          </p>
          <form
            onSubmit={handleNewsletterSubmit}
            className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto"
          >
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address"
              required
              className="flex-1 px-4 py-2.5 bg-white text-sm text-[#222222] focus:outline-none"
            />
            <button
              type="submit"
              disabled={newsletterStatus.type === 'busy'}
              className="px-6 py-2.5 bg-[#333333] hover:bg-[#1F1F1F] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {newsletterStatus.type === 'busy' ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
          {newsletterStatus.text && (
            <p className="mt-3 text-xs font-semibold text-white">{newsletterStatus.text}</p>
          )}
        </div>
      </section>

      {/* Dark Charcoal Classic Footer */}
      <footer className="bg-[#333333] text-[#D8D8D8] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <LogoMark src={settings.logoUrl || BRAND_LOGO_PATH} sizeClass="w-11 h-11" />
                <div>
                  <p className="font-display text-xl font-bold uppercase tracking-wide text-white leading-tight">
                    {settings.siteName || BRAND_NAME}
                  </p>
                  <p className="text-xs text-[#E97D15]">{settings.tagline || BRAND_TAGLINE}</p>
                </div>
              </div>
              <p className="text-xs text-[#BDBDBD] leading-relaxed">
                Daraz Bangladesh affiliate e-commerce storefront powered by Google Blogger and
                Firebase Authentication.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white mb-3">
                Categories
              </h3>
              <ul className="space-y-2 text-xs">
                {displayCategories.slice(0, 4).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryPick(cat.name)}
                      className="hover:text-[#E97D15] transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white mb-3">
                Home & Family
              </h3>
              <ul className="space-y-2 text-xs">
                {displayCategories.slice(4).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryPick(cat.name)}
                      className="hover:text-[#E97D15] transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white mb-3">
                Quick Links
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={onOpenTheme}
                    className="hover:text-[#E97D15] transition-colors cursor-pointer"
                  >
                    Download Blogger XML Theme
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="hover:text-[#E97D15] transition-colors cursor-pointer"
                  >
                    Admin Dashboard
                  </button>
                </li>
                <li className="pt-1 text-[#A8A8A8]">
                  {settings.contactEmail || ADMIN_EMAIL}
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 text-xs text-[#A8A8A8]">
            <span>© {new Date().getFullYear()} {settings.siteName || BRAND_NAME}. All rights reserved.</span>
            <span>Affiliate partner: Daraz Bangladesh · Currency: BDT (৳)</span>
          </div>
        </div>
      </footer>

      {/* Saved Items Slide-Over Drawer */}
      {savedDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Saved products"
          onClick={() => setSavedDrawerOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#333333] text-white flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide">
                Saved Items ({savedProducts.length})
              </h2>
              <button
                type="button"
                onClick={() => setSavedDrawerOpen(false)}
                aria-label="Close saved items"
                className="p-1 hover:text-[#E97D15] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedProducts.length === 0 ? (
                <p className="text-sm text-[#5C5C5C] text-center py-10">
                  No saved items yet. Click the heart icon on any product to bookmark it for later.
                </p>
              ) : (
                savedProducts.map((p) => {
                  const safeAff = safeHttpsUrl(p.affiliateUrl);
                  return (
                    <div key={p.id} className="border border-[#E5E5E5] p-3 flex gap-3">
                      <div className="w-16 h-16 shrink-0 overflow-hidden bg-[#F7F7F7]">
                        <SafeProductImage src={p.images[0]} alt={p.title} titleFallback={p.title} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#222222] line-clamp-2">
                          {p.title}
                        </p>
                        <p className="text-sm font-bold text-[#E97D15] mt-1 tabular-nums">
                          {formatBdt(p.discountedPrice)}
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                          {safeAff && (
                            <a
                              href={safeAff}
                              target="_blank"
                              rel="sponsored nofollow noopener"
                              className="text-[11px] font-bold uppercase text-[#E97D15] hover:underline"
                            >
                              Buy on Daraz
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleSaved(p.id)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#777777] hover:text-[#222222] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        affiliateDisclosure={settings.affiliateDisclosure}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
