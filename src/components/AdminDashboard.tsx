import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Package,
  Plus,
  RefreshCw,
  Rss,
  Settings,
  ShieldCheck,
  Trash2,
  Edit3,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  BRAND_LOGO_PATH,
  BRAND_NAME,
  type BannerPlacement,
  type BannerRecord,
  type BloggerBlog,
  type BloggerPost,
  type CategoryRecord,
  type ProductRecord,
  type SiteSettingsRecord,
  type SubscriberRecord,
} from '../types/store';
import {
  BloggerAuthError,
  createBloggerPost,
  deleteBloggerPost,
  fetchBlogPosts,
  fetchUserBlogs,
  parseBloggerPostToProductDraft,
  updateBloggerPost,
} from '../lib/bloggerApi';
import {
  deleteBanner,
  deleteCategory,
  deleteProduct,
  deleteSubscriber,
  fetchAdminDashboardData,
  initializeDefaultCategories,
  saveBanner,
  saveCategory,
  saveProduct,
  saveSiteSettings,
} from '../lib/storeService';
import { formatBdt, isLikelyDarazUrl, safeHttpsUrl, slugify } from '../lib/validation';
import {
  ConfirmDialog,
  GoogleSignInButton,
  LogoMark,
  SafeProductImage,
} from './BrandPrimitives';
import { AdminProductForm } from './AdminProductForm';

import type { AdminTab } from '../lib/routing';

export function AdminDashboard({
  user,
  isAdmin,
  authReady,
  bloggerToken,
  activeTab,
  onSelectTab,
  onSignIn,
  onSignOut,
  authError,
  signingIn,
  onPublicDataChanged,
  onOpenTheme,
}: {
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  bloggerToken: string | null;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authError: string;
  signingIn: boolean;
  onPublicDataChanged: () => Promise<void>;
  onOpenTheme: () => void;
}) {
  const setActiveTab = onSelectTab;
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [banners, setBanners] = useState<BannerRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord | null>(null);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Partial<ProductRecord> | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);

  // Category quick form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('shirt');
  const [catOrder, setCatOrder] = useState('1');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Banner quick form
  const [bnrTitle, setBnrTitle] = useState('');
  const [bnrSubtitle, setBnrSubtitle] = useState('');
  const [bnrCta, setBnrCta] = useState('');
  const [bnrTarget, setBnrTarget] = useState('');
  const [bnrImage, setBnrImage] = useState('');
  const [bnrPlacement, setBnrPlacement] = useState<BannerPlacement>('hero');
  const [bnrActive, setBnrActive] = useState(true);
  const [editingBnrId, setEditingBnrId] = useState<string | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SiteSettingsRecord | null>(null);
  const [brandsText, setBrandsText] = useState('');

  // Blogger API state
  const [blogs, setBlogs] = useState<BloggerBlog[]>([]);
  const [selectedBlogId, setSelectedBlogId] = useState('');
  const [bloggerPosts, setBloggerPosts] = useState<BloggerPost[]>([]);
  const [bloggerBusy, setBloggerBusy] = useState(false);
  const [bloggerMessage, setBloggerMessage] = useState('');

  // Confirm delete dialog
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const data = await fetchAdminDashboardData();
      setProducts(data.products);
      setCategories(data.categories);
      setBanners(data.banners);
      setSettings(data.settings);
      setSettingsForm(data.settings);
      setBrandsText(data.settings.featuredBrands.join(', '));
      setSelectedBlogId((prev) => prev || data.settings.bloggerBlogId || '');
      setSubscribers(data.subscribers);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load dashboard data.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && authReady) {
      void loadDashboard();
    }
  }, [isAdmin, authReady, loadDashboard]);

  const showToast = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  // --- Product Handlers ---
  const handleSaveProduct = async (
    payload: Omit<ProductRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'>,
    syncToBlogger: boolean
  ) => {
    setBusy(true);
    try {
      let nextPayload = { ...payload };
      if (syncToBlogger) {
        if (!bloggerToken) {
          throw new Error('Sign in with Google again to refresh your Blogger access token.');
        }
        const targetBlogId = selectedBlogId || settings?.bloggerBlogId;
        if (!targetBlogId) {
          throw new Error('Select a Blogger blog under the Blogger Sync tab first.');
        }
        const disclosure = settings?.affiliateDisclosure ?? '';
        const post = nextPayload.bloggerPostId
          ? await updateBloggerPost(
              bloggerToken,
              targetBlogId,
              nextPayload.bloggerPostId,
              nextPayload,
              disclosure
            )
          : await createBloggerPost(bloggerToken, targetBlogId, nextPayload, disclosure);
        nextPayload.bloggerPostId = post.id;
        nextPayload.bloggerPostUrl = post.url ?? nextPayload.bloggerPostUrl;
      }

      await saveProduct(nextPayload, editingProduct?.id);
      setShowProductForm(false);
      setEditingProduct(null);
      await loadDashboard();
      await onPublicDataChanged();
      showToast(
        'ok',
        syncToBlogger
          ? 'Product saved and published to Blogger.'
          : 'Product saved to Shopping With Shila.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadBlogs = async () => {
    if (!bloggerToken) {
      setBloggerMessage('Blogger access token is missing or expired. Please sign in again.');
      return;
    }
    setBloggerBusy(true);
    setBloggerMessage('');
    try {
      const items = await fetchUserBlogs(bloggerToken);
      setBlogs(items);
      if (items.length === 0) {
        setBloggerMessage('No Blogger blogs found for shoppingwithshila@gmail.com.');
      } else if (!selectedBlogId) {
        setSelectedBlogId(items[0].id);
      }
    } catch (err) {
      if (err instanceof BloggerAuthError && err.status === 401) {
        setBloggerMessage('Session expired (401). Sign out and sign in again to refresh access.');
      } else {
        setBloggerMessage(err instanceof Error ? err.message : 'Could not fetch Blogger blogs.');
      }
    } finally {
      setBloggerBusy(false);
    }
  };

  const handleLoadBloggerPosts = async (blogIdOverride?: string) => {
    const blogId = blogIdOverride ?? selectedBlogId;
    if (!bloggerToken || !blogId) return;
    setBloggerBusy(true);
    setBloggerMessage('');
    try {
      const items = await fetchBlogPosts(bloggerToken, blogId, 30);
      setBloggerPosts(items);
      setBloggerMessage(`Loaded ${items.length} live post(s) from Blogger.`);
    } catch (err) {
      setBloggerMessage(err instanceof Error ? err.message : 'Could not load Blogger posts.');
    } finally {
      setBloggerBusy(false);
    }
  };

  const handleSaveSelectedBlog = async (blog: BloggerBlog) => {
    if (!settingsForm) return;
    setBusy(true);
    try {
      const next = {
        ...settingsForm,
        bloggerBlogId: blog.id,
        bloggerBlogUrl: blog.url,
        siteUrl: settingsForm.siteUrl || blog.url,
      };
      await saveSiteSettings(next);
      setSettings(next);
      setSettingsForm(next);
      setSelectedBlogId(blog.id);
      await onPublicDataChanged();
      showToast('ok', `Linked Blogger blog: ${blog.name}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to link Blogger blog.');
    } finally {
      setBusy(false);
    }
  };

  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveCategory(
        {
          name: catName,
          slug: slugify(catName, 80),
          description: catDesc,
          iconKey: catIcon,
          sortOrder: Number(catOrder) || 0,
          featured: true,
          active: true,
        },
        editingCatId ?? undefined
      );
      setCatName('');
      setCatDesc('');
      setCatOrder('1');
      setEditingCatId(null);
      await loadDashboard();
      await onPublicDataChanged();
      showToast('ok', 'Category saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleBannerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveBanner(
        {
          title: bnrTitle,
          subtitle: bnrSubtitle,
          ctaLabel: bnrCta,
          targetUrl: bnrTarget,
          imageUrl: bnrImage,
          placement: bnrPlacement,
          sortOrder: 1,
          active: bnrActive,
        },
        editingBnrId ?? undefined
      );
      setBnrTitle('');
      setBnrSubtitle('');
      setBnrCta('');
      setBnrTarget('');
      setBnrImage('');
      setEditingBnrId(null);
      await loadDashboard();
      await onPublicDataChanged();
      showToast('ok', 'Banner saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save banner.');
    } finally {
      setBusy(false);
    }
  };

  const handleSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setBusy(true);
    try {
      const next = {
        ...settingsForm,
        featuredBrands: brandsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 24),
      };
      await saveSiteSettings(next);
      setSettings(next);
      setSettingsForm(next);
      await onPublicDataChanged();
      showToast('ok', 'SEO & site settings saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setBusy(false);
    }
  };

  const exportSubscribersCsv = () => {
    const rows = ['email,source', ...subscribers.map((s) => `${s.email},${s.source}`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shopping-with-shila-subscribers.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // --- Auth Gate ---
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <p className="text-sm text-[#5C5C5C]">Checking administrator session...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-xl p-8 text-center">
          <LogoMark src={BRAND_LOGO_PATH} sizeClass="w-20 h-20 mx-auto mb-4" />
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CF6A09] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Administrator Access Only</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#222222] mb-2">
            {BRAND_NAME} Admin
          </h1>
          <p className="text-sm text-[#5C5C5C] mb-6 leading-relaxed">
            Sign in with Google using the authorized, verified administrator account{' '}
            <strong className="text-[#222222]">{ADMIN_EMAIL}</strong> to manage products,
            categories, banners, Daraz affiliate links, SEO settings, and live Blogger posts.
          </p>

          {authError && (
            <div className="mb-5 p-3.5 rounded-lg bg-[#FFF3E6] border border-[#F2CBA5] text-xs text-[#CF6A09] text-left">
              <p className="font-bold text-[#9A4B04] mb-0.5">
                {authError.toLowerCase().includes('access denied')
                  ? 'Access Denied'
                  : 'Sign-In Issue'}
              </p>
              <p>{authError}</p>
            </div>
          )}

          <div className="flex justify-center">
            <GoogleSignInButton
              onClick={() => void onSignIn()}
              disabled={signingIn}
              label="Continue with Google"
            />
          </div>

          <p className="mt-6 text-xs text-[#5C5C5C] leading-relaxed">
            No public registration, customer login, or password login is enabled. Server-side
            Firestore Security Rules enforce verified Google identity on every write.
          </p>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'banners', label: 'Banners', icon: ImageIcon },
    { id: 'affiliates', label: 'Affiliate Links', icon: Link2 },
    { id: 'blogger', label: 'Blogger Sync', icon: Rss },
    { id: 'seo', label: 'SEO & Settings', icon: Settings },
    { id: 'subscribers', label: 'Subscribers', icon: Mail },
  ];

  const publishedCount = products.filter((p) => p.published).length;
  const draftCount = products.length - publishedCount;
  const bloggerReady = Boolean(bloggerToken && (selectedBlogId || settings?.bloggerBlogId));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Admin Profile Strip */}
      <div className="bg-white border border-[#E5E5E5] rounded-xl p-5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <LogoMark src={BRAND_LOGO_PATH} sizeClass="w-11 h-11" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#222222] truncate">
              {user.displayName || 'Administrator'}
            </p>
            <p className="text-xs text-[#5C5C5C] truncate">
              {user.email} · Verified Admin ·{' '}
              {bloggerToken ? 'Blogger Connected' : 'Sign in again to refresh Blogger token'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!bloggerToken && (
            <GoogleSignInButton
              onClick={() => void onSignIn()}
              disabled={signingIn}
              label="Reconnect Blogger"
            />
          )}
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-xs font-semibold text-[#222222] hover:bg-[#F4F4F4] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#333333] text-white text-xs font-semibold hover:bg-[#1F1F1F] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`mb-5 px-4 py-3 rounded-lg text-sm font-medium border ${
            notice.type === 'ok'
              ? 'bg-[#FFF3E6] border-[#E8C5A0] text-[#333333]'
              : 'bg-[#FFF3E6] border-[#F2CBA5] text-[#CF6A09]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white border border-[#E5E5E5] rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setShowProductForm(false);
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                  active
                    ? 'bg-[#FFF3E6] text-[#E97D15] font-semibold'
                    : 'text-[#444444] hover:bg-[#F4F4F4] hover:text-[#222222]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 min-w-0">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Published Products', value: publishedCount },
                  { label: 'Draft Products', value: draftCount },
                  { label: 'Categories', value: categories.length },
                  { label: 'Active Banners', value: banners.filter((b) => b.active).length },
                  { label: 'Affiliate Links', value: products.filter((p) => p.affiliateUrl).length },
                  { label: 'Newsletter Subscribers', value: subscribers.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white border border-[#E5E5E5] rounded-xl p-5"
                  >
                    <p className="text-xs text-[#5C5C5C] mb-1">{stat.label}</p>
                    <p className="text-2xl font-bold text-[#222222] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-xl p-6">
                <h2 className="font-display text-xl font-bold text-[#222222] mb-2">
                  Quick Actions
                </h2>
                <p className="text-sm text-[#5C5C5C] mb-5">
                  Manage your Shopping With Shila affiliate catalog, Blogger API v3 posts, and XML theme export.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('products');
                      setEditingProduct(null);
                      setShowProductForm(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('blogger')}
                    className="px-4 py-2.5 rounded-lg bg-[#333333] text-white text-sm font-semibold hover:bg-[#1F1F1F] cursor-pointer"
                  >
                    Connect Blogger Posts
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTheme}
                    className="px-4 py-2.5 rounded-lg border border-[#D4D4D4] text-sm font-medium text-[#222222] hover:border-[#C6AC66] cursor-pointer"
                  >
                    Download XML Theme
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-5">
              {showProductForm ? (
                <AdminProductForm
                  editingProduct={editingProduct}
                  categories={categories}
                  bloggerReady={bloggerReady}
                  busy={busy}
                  onSave={handleSaveProduct}
                  onCancel={() => {
                    setShowProductForm(false);
                    setEditingProduct(null);
                  }}
                />
              ) : (
                <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden">
                  <div className="p-5 border-b border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#222222]">
                        Products ({products.length})
                      </h2>
                      <p className="text-xs text-[#5C5C5C]">
                        Every product supports gallery images, specs, colors, Daraz affiliate URL, and SEO fields.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setShowProductForm(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Product
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="p-10 text-center text-sm text-[#5C5C5C]">
                      No products added yet. Click <strong>Add Product</strong> to publish your first Daraz Bangladesh affiliate listing.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-[#F4F4F4] border-b border-[#E5E5E5] text-xs text-[#5C5C5C]">
                          <tr>
                            <th className="py-3 px-4 font-semibold">Product</th>
                            <th className="py-3 px-4 font-semibold">Category</th>
                            <th className="py-3 px-4 font-semibold">Price (BDT)</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E5E5]">
                          {products.map((p) => (
                            <tr key={p.id} className="hover:bg-[#FAFAFA]">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  <div className="w-11 h-11 rounded-md overflow-hidden border border-[#E5E5E5] shrink-0">
                                    <SafeProductImage src={p.images[0]} alt={p.title} titleFallback={p.title} />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#222222] truncate max-w-[220px]">
                                      {p.title}
                                    </p>
                                    <p className="text-xs text-[#5C5C5C]">
                                      {p.bloggerPostId ? 'Synced to Blogger' : 'Storefront only'}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-[#444444] whitespace-nowrap">
                                {p.category}
                              </td>
                              <td className="py-3 px-4 tabular-nums whitespace-nowrap font-semibold text-[#E97D15]">
                                {formatBdt(p.discountedPrice)}
                              </td>
                              <td className="py-3 px-4 text-xs text-[#444444] whitespace-nowrap">
                                {p.published ? 'Published' : 'Draft'} · {p.availability}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setShowProductForm(true);
                                  }}
                                  className="p-1.5 text-[#333333] hover:bg-[#FFF3E6] rounded mr-1 cursor-pointer"
                                  aria-label={`Edit ${p.title}`}
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      title: 'Delete Product?',
                                      description: `Remove "${p.title}" from Shopping With Shila? This cannot be undone.`,
                                      action: async () => {
                                        await deleteProduct(p.id);
                                        await loadDashboard();
                                        await onPublicDataChanged();
                                        showToast('ok', 'Product deleted.');
                                      },
                                    })
                                  }
                                  className="p-1.5 text-[#E97D15] hover:bg-[#FFF3E6] rounded cursor-pointer"
                                  aria-label={`Delete ${p.title}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCategorySubmit}
                className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold text-[#222222]">
                    {editingCatId ? 'Edit Category' : 'Add Category'}
                  </h2>
                  {categories.length === 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await initializeDefaultCategories();
                          await loadDashboard();
                          await onPublicDataChanged();
                          showToast('ok', 'Initialized 7 core marketplace categories.');
                        } catch (err) {
                          showToast(
                            'error',
                            err instanceof Error ? err.message : 'Unable to initialize categories.'
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#333333] text-white text-xs font-semibold hover:bg-[#1F1F1F] cursor-pointer"
                    >
                      Initialize 7 Default Categories
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category name"
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <input
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Short description"
                    className="md:col-span-2 px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <select
                    value={catIcon}
                    onChange={(e) => setCatIcon(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm bg-white"
                  >
                    <option value="shirt">Fashion (Shirt)</option>
                    <option value="briefcase">Men (Briefcase)</option>
                    <option value="smartphone">Electronics</option>
                    <option value="heart">Beauty (Heart)</option>
                    <option value="home">Home & Living</option>
                    <option value="baby">Baby & Kids</option>
                    <option value="paw">Pet Supplies</option>
                    <option value="bag">Shopping Bag</option>
                    <option value="tag">Tag</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatName('');
                        setCatDesc('');
                      }}
                      className="px-4 py-2 rounded-lg border border-[#D4D4D4] text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-[#E97D15] text-white text-xs font-semibold hover:bg-[#CF6A09] cursor-pointer"
                  >
                    {editingCatId ? 'Update Category' : 'Save Category'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
                {categories.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5C5C]">
                    No custom categories stored yet. The storefront currently displays the 7 core default labels.
                  </p>
                ) : (
                  categories.map((cat) => (
                    <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#222222]">{cat.name}</p>
                        <p className="text-xs text-[#5C5C5C]">{cat.description}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setCatName(cat.name);
                            setCatDesc(cat.description);
                            setCatIcon(cat.iconKey);
                            setCatOrder(String(cat.sortOrder));
                          }}
                          className="p-1.5 text-[#333333] hover:bg-[#FFF3E6] rounded cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete Category?',
                              description: `Delete category "${cat.name}"?`,
                              action: async () => {
                                await deleteCategory(cat.id);
                                await loadDashboard();
                                await onPublicDataChanged();
                              },
                            })
                          }
                          className="p-1.5 text-[#E97D15] hover:bg-[#FFF3E6] rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'banners' && (
            <div className="space-y-5">
              <form
                onSubmit={handleBannerSubmit}
                className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-[#222222]">
                  {editingBnrId ? 'Edit Promotional Banner' : 'Add Promotional Banner'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    required
                    value={bnrTitle}
                    onChange={(e) => setBnrTitle(e.target.value)}
                    placeholder="Banner headline"
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <select
                    value={bnrPlacement}
                    onChange={(e) => setBnrPlacement(e.target.value as BannerPlacement)}
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm bg-white"
                  >
                    <option value="hero">Hero Banner</option>
                    <option value="promo_strip">Promo Strip</option>
                    <option value="section_banner">Section Banner</option>
                  </select>
                  <input
                    value={bnrSubtitle}
                    onChange={(e) => setBnrSubtitle(e.target.value)}
                    placeholder="Supporting subtitle"
                    className="md:col-span-2 px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <input
                    value={bnrCta}
                    onChange={(e) => setBnrCta(e.target.value)}
                    placeholder="Button label (e.g., Shop Daraz Deals)"
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <input
                    value={bnrTarget}
                    onChange={(e) => setBnrTarget(e.target.value)}
                    placeholder="Target URL (https:// or #catalog-section)"
                    className="px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                  <input
                    value={bnrImage}
                    onChange={(e) => setBnrImage(e.target.value)}
                    placeholder="Optional image URL (https://...)"
                    className="md:col-span-2 px-3 py-2 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-[#222222]">
                    <input
                      type="checkbox"
                      checked={bnrActive}
                      onChange={(e) => setBnrActive(e.target.checked)}
                      className="accent-[#E97D15]"
                    />
                    Active on storefront
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-[#E97D15] text-white text-xs font-semibold hover:bg-[#CF6A09] cursor-pointer"
                  >
                    Save Banner
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
                {banners.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5C5C]">No custom banners saved yet.</p>
                ) : (
                  banners.map((b) => (
                    <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#222222]">
                          {b.title}{' '}
                          <span className="text-xs font-normal text-[#5C5C5C]">
                            · {b.placement} · {b.active ? 'Active' : 'Hidden'}
                          </span>
                        </p>
                        <p className="text-xs text-[#5C5C5C]">{b.subtitle}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBnrId(b.id);
                            setBnrTitle(b.title);
                            setBnrSubtitle(b.subtitle);
                            setBnrCta(b.ctaLabel);
                            setBnrTarget(b.targetUrl);
                            setBnrImage(b.imageUrl);
                            setBnrPlacement(b.placement);
                            setBnrActive(b.active);
                          }}
                          className="p-1.5 text-[#333333] hover:bg-[#FFF3E6] rounded cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete Banner?',
                              description: `Remove banner "${b.title}"?`,
                              action: async () => {
                                await deleteBanner(b.id);
                                await loadDashboard();
                                await onPublicDataChanged();
                              },
                            })
                          }
                          className="p-1.5 text-[#E97D15] hover:bg-[#FFF3E6] rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'affiliates' && (
            <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#E5E5E5]">
                <h2 className="font-display text-2xl font-bold text-[#222222]">
                  Daraz Affiliate Link Manager
                </h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  All outgoing links enforce rel=&quot;sponsored nofollow noopener&quot; and target=&quot;_blank&quot;.
                </p>
              </div>
              {products.length === 0 ? (
                <p className="p-8 text-sm text-[#5C5C5C] text-center">
                  No affiliate URLs configured yet. Add products to audit their Daraz links here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F4F4F4] border-b border-[#E5E5E5] text-xs text-[#5C5C5C]">
                      <tr>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Affiliate URL</th>
                        <th className="py-3 px-4">Check</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E5]">
                      {products.map((p) => {
                        const safe = safeHttpsUrl(p.affiliateUrl);
                        const daraz = isLikelyDarazUrl(p.affiliateUrl);
                        return (
                          <tr key={p.id}>
                            <td className="py-3 px-4 font-medium text-[#222222] whitespace-nowrap">
                              {p.title}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-[#5C5C5C] max-w-[260px] truncate">
                              {p.affiliateUrl}
                            </td>
                            <td className="py-3 px-4 text-xs whitespace-nowrap">
                              {safe && daraz
                                ? 'Valid HTTPS Daraz'
                                : safe
                                  ? 'HTTPS (non-Daraz host)'
                                  : 'Invalid URL'}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {safe && (
                                <a
                                  href={safe}
                                  target="_blank"
                                  rel="sponsored nofollow noopener"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#E97D15] hover:underline mr-3"
                                >
                                  Open
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(p);
                                  setActiveTab('products');
                                  setShowProductForm(true);
                                }}
                                className="text-xs font-semibold text-[#333333] hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'blogger' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] pb-4 mb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#222222]">
                      Blogger API v3 Live Sync
                    </h2>
                    <p className="text-xs text-[#5C5C5C] mt-1">
                      Access token stays strictly in memory — never written to localStorage.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={bloggerBusy}
                    onClick={() => void handleLoadBlogs()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E97D15] text-white text-xs font-semibold hover:bg-[#CF6A09] cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${bloggerBusy ? 'animate-spin' : ''}`} />
                    Load My Blogs
                  </button>
                </div>

                {bloggerMessage && (
                  <p className="text-xs text-[#333333] bg-[#FFF3E6] border border-[#E8C5A0] rounded-lg px-3.5 py-2.5 mb-4">
                    {bloggerMessage}
                  </p>
                )}

                {!bloggerToken && (
                  <div className="p-4 rounded-lg bg-[#F8F4E8] border border-[#E3D5AA] mb-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#5A481B]">
                      Sign in with Google to issue a fresh in-memory Blogger API access token.
                    </p>
                    <GoogleSignInButton
                      onClick={() => void onSignIn()}
                      disabled={signingIn}
                      label="Connect Google Blogger"
                    />
                  </div>
                )}

                {blogs.length > 0 && (
                  <div className="space-y-3 mb-6">
                    <p className="text-xs font-semibold text-[#222222]">Your Blogger Blogs</p>
                    {blogs.map((blog) => (
                      <div
                        key={blog.id}
                        className="p-4 rounded-lg border border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#222222]">{blog.name}</p>
                          <p className="text-xs text-[#5C5C5C]">
                            {blog.url} · ID: {blog.id}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveSelectedBlog(blog)}
                            className="px-3.5 py-1.5 rounded-lg border border-[#D4D4D4] text-xs font-semibold text-[#222222] hover:border-[#C6AC66] cursor-pointer"
                          >
                            {settings?.bloggerBlogId === blog.id ? 'Active Blog' : 'Set Active'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBlogId(blog.id);
                              void handleLoadBloggerPosts(blog.id);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#333333] text-white text-xs font-semibold hover:bg-[#1F1F1F] cursor-pointer"
                          >
                            Fetch Posts
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {bloggerPosts.length > 0 && (
                  <div className="border-t border-[#E5E5E5] pt-4">
                    <h3 className="text-sm font-semibold text-[#222222] mb-3">
                      Live Blogger Posts ({bloggerPosts.length})
                    </h3>
                    <div className="divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-lg">
                      {bloggerPosts.map((post) => (
                        <div
                          key={post.id}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#222222] truncate max-w-md">
                              {post.title}
                            </p>
                            <p className="text-xs text-[#5C5C5C]">
                              {(post.labels ?? []).join(', ') || 'No labels'}
                            </p>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const draft = parseBloggerPostToProductDraft(post);
                                setEditingProduct(draft);
                                setActiveTab('products');
                                setShowProductForm(true);
                              }}
                              className="px-3 py-1.5 rounded-md border border-[#D4D4D4] text-xs font-semibold text-[#222222] hover:border-[#C6AC66] cursor-pointer"
                            >
                              Import to Store
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: 'Delete Blogger Post?',
                                  description: `Permanently delete "${post.title}" from your live Google Blogger site?`,
                                  action: async () => {
                                    if (!bloggerToken || !selectedBlogId) return;
                                    await deleteBloggerPost(bloggerToken, selectedBlogId, post.id);
                                    await handleLoadBloggerPosts(selectedBlogId);
                                    showToast('ok', 'Blogger post deleted.');
                                  },
                                })
                              }
                              className="px-3 py-1.5 rounded-md bg-[#FFF3E6] text-xs font-semibold text-[#CF6A09] hover:bg-[#FFE2C6] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'seo' && settingsForm && (
            <form
              onSubmit={handleSettingsSubmit}
              className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#222222] border-b border-[#E5E5E5] pb-3">
                SEO, Branding & Affiliate Disclosure Settings
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Site Name
                  </label>
                  <input
                    value={settingsForm.siteName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, siteName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Tagline
                  </label>
                  <input
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, tagline: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Blogger-Hosted Logo URL (used in XML export)
                  </label>
                  <input
                    value={settingsForm.logoUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, logoUrl: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Live Blog URL (https://...)
                  </label>
                  <input
                    value={settingsForm.siteUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, siteUrl: e.target.value })
                    }
                    placeholder="https://shoppingwithshila.blogspot.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Default SEO Title
                  </label>
                  <input
                    value={settingsForm.seoTitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, seoTitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Default SEO Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={settingsForm.seoDescription}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, seoDescription: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Daraz Affiliate Disclosure
                  </label>
                  <textarea
                    rows={3}
                    value={settingsForm.affiliateDisclosure}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        affiliateDisclosure: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Featured Brands (comma separated)
                  </label>
                  <input
                    value={brandsText}
                    onChange={(e) => setBrandsText(e.target.value)}
                    placeholder="e.g., Xiaomi, Aarong, Bata, Walton"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-3 border-t border-[#E5E5E5]">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] cursor-pointer"
                >
                  Save SEO & Settings
                </button>
              </div>
            </form>
          )}

          {activeTab === 'subscribers' && (
            <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#222222]">
                    Newsletter Subscribers ({subscribers.length})
                  </h2>
                  <p className="text-xs text-[#5C5C5C]">
                    PII-isolated collection — readable only by verified admin {ADMIN_EMAIL}.
                  </p>
                </div>
                {subscribers.length > 0 && (
                  <button
                    type="button"
                    onClick={exportSubscribersCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-xs font-semibold text-[#222222] hover:border-[#C6AC66] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                )}
              </div>
              {subscribers.length === 0 ? (
                <p className="p-8 text-sm text-[#5C5C5C] text-center">
                  No newsletter subscribers yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E5E5]">
                  {subscribers.map((sub) => (
                    <div key={sub.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#222222]">{sub.email}</p>
                        <p className="text-xs text-[#5C5C5C]">{sub.source}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Remove Subscriber?',
                            description: `Delete "${sub.email}" from the newsletter list?`,
                            action: async () => {
                              await deleteSubscriber(sub.id);
                              await loadDashboard();
                            },
                          })
                        }
                        className="p-1.5 text-[#E97D15] hover:bg-[#FFF3E6] rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        busy={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setBusy(true);
          try {
            await confirmState.action();
            setConfirmState(null);
          } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Action failed.');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
