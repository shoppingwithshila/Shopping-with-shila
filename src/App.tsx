import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Mail, Globe, ShoppingBag } from 'lucide-react';
import {
  ADMIN_EMAIL,
  BRAND_LOGO_PATH,
  BRAND_NAME,
  DEFAULT_SITE_SETTINGS,
  type AppView,
  type BannerRecord,
  type CategoryRecord,
  type ProductRecord,
  type SiteSettingsRecord,
} from './types/store';
import {
  adminGoogleSignIn,
  initAuth,
  logoutAdmin,
  testConnection,
} from './lib/firebase';
import { fetchPublicStoreData } from './lib/storeService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LogoMark } from './components/BrandPrimitives';
import { StorefrontView } from './components/StorefrontView';
import { AdminDashboard } from './components/AdminDashboard';
import { ThemeAndGuidesView } from './components/ThemeAndGuidesView';
import {
  adminTabToHash,
  navigateHash,
  parseCurrentRoute,
  type AdminTab,
} from './lib/routing';

function AppShell() {
  const initialRoute = parseCurrentRoute();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [adminTab, setAdminTab] = useState<AdminTab>(initialRoute.adminTab);
  const [isLoginRoute, setIsLoginRoute] = useState(initialRoute.isLoginRoute);
  const [loadingStore, setLoadingStore] = useState(true);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [banners, setBanners] = useState<BannerRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SITE_SETTINGS);

  // Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [bloggerToken, setBloggerToken] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const loadPublicData = useCallback(async () => {
    setLoadingStore(true);
    try {
      const data = await fetchPublicStoreData();
      setProducts(data.products);
      setCategories(data.categories);
      setBanners(data.banners);
      setSettings(data.settings);
    } catch (err) {
      console.error('Failed to load storefront data:', err);
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void loadPublicData();
    const unsubscribe = initAuth((signedUser, authorized, token) => {
      setUser(signedUser);
      setIsAdmin(authorized);
      setBloggerToken(token);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadPublicData]);

  // Listen to browser hash/history changes for SPA back/forward & manual route entry
  useEffect(() => {
    const syncFromUrl = () => {
      const parsed = parseCurrentRoute();
      setView(parsed.view);
      setAdminTab(parsed.adminTab);
      setIsLoginRoute(parsed.isLoginRoute);
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  // Auth route guard:
  // - Unauthenticated visitor on any protected admin route -> redirect to /#/admin-login
  // - Authenticated verified admin on /#/admin-login -> redirect to /#/admin
  useEffect(() => {
    if (!authReady || view !== 'admin') return;
    if (!user || !isAdmin) {
      if (!isLoginRoute) {
        setIsLoginRoute(true);
        navigateHash('/#/admin-login', true);
      }
    } else if (isLoginRoute) {
      setIsLoginRoute(false);
      navigateHash(adminTabToHash(adminTab), true);
    }
  }, [authReady, view, user, isAdmin, isLoginRoute, adminTab]);

  // Helper navigation methods keeping hash URL synchronized
  const goStorefront = () => {
    setView('storefront');
    setIsLoginRoute(false);
    navigateHash('/#/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goTheme = () => {
    setView('theme');
    setIsLoginRoute(false);
    navigateHash('/#/theme');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goAdmin = (tab: AdminTab = adminTab) => {
    setView('admin');
    setAdminTab(tab);
    if (isAdmin && user) {
      setIsLoginRoute(false);
      navigateHash(adminTabToHash(tab));
    } else {
      setIsLoginRoute(true);
      navigateHash('/#/admin-login');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAdminTab = (tab: AdminTab) => {
    setAdminTab(tab);
    setIsLoginRoute(false);
    navigateHash(adminTabToHash(tab));
  };

  // Dynamic SEO title & description synced with saved settings
  useEffect(() => {
    if (settings.seoTitle) {
      document.title = settings.seoTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.seoDescription) {
      metaDesc.setAttribute('content', settings.seoDescription);
    }
  }, [settings.seoTitle, settings.seoDescription]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      const result = await adminGoogleSignIn();
      setUser(result.user);
      setIsAdmin(true);
      setBloggerToken(result.accessToken);
      setIsLoginRoute(false);
      navigateHash(adminTabToHash(adminTab), true);
    } catch (err) {
      setUser(null);
      setIsAdmin(false);
      setBloggerToken(null);
      setIsLoginRoute(true);
      navigateHash('/#/admin-login', true);
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    setUser(null);
    setIsAdmin(false);
    setBloggerToken(null);
    setAuthError('');
    setAdminTab('overview');
    setIsLoginRoute(true);
    navigateHash('/#/admin-login', true);
  };

  const jumpToSection = (sectionId: string) => {
    setView('storefront');
    setIsLoginRoute(false);
    navigateHash('/#/');
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F4F4] text-[#222222]">
      {/* Row 1: Slim Top Orange Welcome Bar */}
      <div className="bg-[#E97D15] text-white text-[11px] font-medium tracking-wide">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-4">
          <p className="truncate">
            WELCOME TO {(settings.siteName || BRAND_NAME).toUpperCase()} · DARAZ BANGLADESH AFFILIATE STORE
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={`mailto:${settings.contactEmail || ADMIN_EMAIL}`}
              aria-label="Email Shopping With Shila"
              className="hover:opacity-80 transition-opacity"
            >
              <Mail className="w-3.5 h-3.5" />
            </a>
            {settings.bloggerBlogUrl && (
              <a
                href={settings.bloggerBlogUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Blogger site"
                className="hover:opacity-80 transition-opacity"
              >
                <Globe className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => jumpToSection('catalog-section')}
              aria-label="Browse products"
              className="hover:opacity-80 transition-opacity cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Sticky Dark Charcoal Brand & Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#333333] text-white h-16 border-b border-[#262626]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Logo + Bold Condensed Brand Wordmark */}
          <button
            type="button"
            onClick={goStorefront}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogoMark src={settings.logoUrl || BRAND_LOGO_PATH} sizeClass="w-9 h-9" />
            <span className="font-display text-2xl font-bold tracking-wider uppercase text-white whitespace-nowrap">
              {settings.siteName || BRAND_NAME}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold tracking-wider uppercase text-[#E5E5E5]">
            <button
              type="button"
              onClick={goStorefront}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'storefront'
                  ? 'text-white border-[#E97D15]'
                  : 'border-transparent hover:text-[#E97D15]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => jumpToSection('catalog-section')}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#E97D15] transition-colors cursor-pointer"
            >
              Products
            </button>
            <button
              type="button"
              onClick={goTheme}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'theme'
                  ? 'text-white border-[#E97D15]'
                  : 'border-transparent hover:text-[#E97D15]'
              }`}
            >
              XML Theme
            </button>
            <button
              type="button"
              onClick={() => {
                goTheme();
                setTimeout(() => {
                  document.getElementById('setup-guides')?.scrollIntoView({ behavior: 'smooth' });
                }, 60);
              }}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#E97D15] transition-colors cursor-pointer"
            >
              Guides
            </button>
          </nav>

          {/* Zone 3: Admin Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={goTheme}
              className="md:hidden px-2.5 py-1.5 rounded bg-[#444444] text-[11px] font-semibold uppercase tracking-wide text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Theme
            </button>
            <button
              type="button"
              onClick={() => goAdmin(adminTab)}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'admin'
                  ? 'bg-white text-[#333333]'
                  : 'bg-[#E97D15] text-white hover:bg-[#CF6A09]'
              }`}
            >
              {isAdmin ? 'Admin Panel' : 'Admin Login'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'storefront' && (
          <StorefrontView
            products={products}
            categories={categories}
            banners={banners}
            settings={settings}
            loading={loadingStore}
            isAdmin={isAdmin}
            onOpenAdmin={() => goAdmin('overview')}
            onOpenTheme={goTheme}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard
            user={user}
            isAdmin={isAdmin}
            authReady={authReady}
            bloggerToken={bloggerToken}
            activeTab={adminTab}
            onSelectTab={handleSelectAdminTab}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            authError={authError}
            signingIn={signingIn}
            onPublicDataChanged={loadPublicData}
            onOpenTheme={goTheme}
          />
        )}

        {view === 'theme' && <ThemeAndGuidesView settings={settings} />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
