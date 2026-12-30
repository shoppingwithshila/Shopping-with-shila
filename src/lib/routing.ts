import type { AppView } from '../types/store';

export type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'banners'
  | 'affiliates'
  | 'blogger'
  | 'seo'
  | 'subscribers';

export interface ParsedRoute {
  view: AppView;
  adminTab: AdminTab;
  isLoginRoute: boolean;
}

const ADMIN_TAB_SLUGS: Record<AdminTab, string> = {
  overview: '/#/admin',
  products: '/#/admin/products',
  categories: '/#/admin/categories',
  banners: '/#/admin/banners',
  affiliates: '/#/admin/affiliates',
  blogger: '/#/admin/blogger',
  seo: '/#/admin/settings',
  subscribers: '/#/admin/subscribers',
};

export function adminTabToHash(tab: AdminTab): string {
  return ADMIN_TAB_SLUGS[tab] || '/#/admin';
}

export function viewToHash(view: AppView, adminTab: AdminTab = 'overview', isLogin = false): string {
  if (view === 'theme') return '/#/theme';
  if (view === 'admin') {
    if (isLogin) return '/#/admin-login';
    return adminTabToHash(adminTab);
  }
  return '/#/';
}

function normalizePath(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^#+/, '').replace(/\/+$/, '');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function parseCurrentRoute(): ParsedRoute {
  if (typeof window === 'undefined') {
    return { view: 'storefront', adminTab: 'overview', isLoginRoute: false };
  }

  const hash = window.location.hash;
  const searchParams = new URLSearchParams(window.location.search);
  const queryView = searchParams.get('view')?.toLowerCase();

  const candidates = [
    hash ? normalizePath(hash) : '',
    window.location.pathname && window.location.pathname !== '/'
      ? normalizePath(window.location.pathname)
      : '',
  ].filter(Boolean);

  for (const path of candidates) {
    if (path === '/admin-login' || path === '/admin/login') {
      return { view: 'admin', adminTab: 'overview', isLoginRoute: true };
    }
    if (path === '/admin' || path === '/admin/overview') {
      return { view: 'admin', adminTab: 'overview', isLoginRoute: false };
    }
    if (path === '/admin/products') {
      return { view: 'admin', adminTab: 'products', isLoginRoute: false };
    }
    if (path === '/admin/categories') {
      return { view: 'admin', adminTab: 'categories', isLoginRoute: false };
    }
    if (path === '/admin/banners') {
      return { view: 'admin', adminTab: 'banners', isLoginRoute: false };
    }
    if (path === '/admin/affiliates') {
      return { view: 'admin', adminTab: 'affiliates', isLoginRoute: false };
    }
    if (path === '/admin/blogger') {
      return { view: 'admin', adminTab: 'blogger', isLoginRoute: false };
    }
    if (path === '/admin/settings' || path === '/admin/seo') {
      return { view: 'admin', adminTab: 'seo', isLoginRoute: false };
    }
    if (path === '/admin/subscribers') {
      return { view: 'admin', adminTab: 'subscribers', isLoginRoute: false };
    }
    if (path === '/theme') {
      return { view: 'theme', adminTab: 'overview', isLoginRoute: false };
    }
  }

  if (queryView === 'admin-login') {
    return { view: 'admin', adminTab: 'overview', isLoginRoute: true };
  }
  if (queryView === 'admin') {
    return { view: 'admin', adminTab: 'overview', isLoginRoute: false };
  }
  if (queryView === 'theme') {
    return { view: 'theme', adminTab: 'overview', isLoginRoute: false };
  }

  return { view: 'storefront', adminTab: 'overview', isLoginRoute: false };
}

export function navigateHash(targetHash: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const normalized = targetHash.startsWith('#') ? targetHash : targetHash.replace(/^\/+/, '');
  const fullUrl = normalized.startsWith('#')
    ? `/${normalized}`
    : targetHash.startsWith('/#')
      ? targetHash
      : `/#${normalized}`;

  if (replace) {
    window.history.replaceState(null, '', fullUrl);
  } else {
    window.history.pushState(null, '', fullUrl);
  }
}
