import {
  ADMIN_EMAIL,
  BRAND_NAME,
  BRAND_TAGLINE,
  DEFAULT_BLOGGER_ADMIN_URL,
  DEFAULT_CATEGORY_NAMES,
  type SiteSettingsRecord,
} from '../types/store';
import { EMBEDDED_BRAND_LOGO_DATA_URI } from './embeddedBrandLogo';
import { escapeXml, safeHttpsUrl } from './validation';

export interface ThemeValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    sizeKb: number;
    sections: number;
    widgets: number;
    lines: number;
  };
}

function encodeLabelHref(label: string): string {
  return `/search/label/${encodeURIComponent(label).replace(/'/g, '%27')}`;
}

export function generateBloggerThemeXml(
  settings: SiteSettingsRecord,
  adminPanelUrlOverride?: string
): string {
  const siteName = escapeXml(settings.siteName || BRAND_NAME);
  const tagline = escapeXml(settings.tagline || BRAND_TAGLINE);
  const rawDesc =
    settings.seoDescription ||
    'Discover curated Daraz Bangladesh fashion, electronics, beauty, home living, baby essentials, and pet supplies at Shopping With Shila. Prices in BDT.';
  const seoDescription = escapeXml(rawDesc.replace(/৳/g, 'BDT'));
  const disclosure = escapeXml(
    settings.affiliateDisclosure ||
      'Affiliate Disclosure: Shopping With Shila participates in the Daraz Bangladesh affiliate program. When you buy through our links, we may earn a small commission at no extra cost to you.'
  );

  // Prefer a user-configured HTTPS hosted logo URL; otherwise embed the real
  // circular Shopping With Shila uploaded logo so Blogger never shows a broken icon.
  const validHostedLogo = safeHttpsUrl(settings.logoUrl || '');
  const hasRealHostedLogo =
    Boolean(validHostedLogo) &&
    !validHostedLogo.includes('YOUR_BLOG_HOSTED_LOGO_URL') &&
    !validHostedLogo.includes('YOUR-SITE');
  const ogLogoUrl = escapeXml(hasRealHostedLogo ? validHostedLogo : '');
  const effectiveLogoSrc = hasRealHostedLogo
    ? validHostedLogo
    : EMBEDDED_BRAND_LOGO_DATA_URI;
  const safeSiteUrl =
    safeHttpsUrl(settings.siteUrl || settings.bloggerBlogUrl) ||
    'https://shoppingwithshila.blogspot.com';
  const resolvedAdminBase =
    safeHttpsUrl(adminPanelUrlOverride || '') || DEFAULT_BLOGGER_ADMIN_URL;
  const isBloggerAdmin = resolvedAdminBase.includes('blogger.com');
  const adminPanelHref = escapeXml(
    isBloggerAdmin || resolvedAdminBase.includes('#')
      ? resolvedAdminBase
      : `${resolvedAdminBase.replace(/\/+$/, '')}/#/admin-login`
  );
  const robots = escapeXml(settings.robotsMeta || 'index, follow');
  const contactEmail = escapeXml(settings.contactEmail || ADMIN_EMAIL);

  const jsonSafe = (val: string) => val.replace(/[<>&"\\]/g, '').trim();

  const headerBrandVisual = `<img alt='${siteName} logo' class='sws-logo-img' src='${escapeXml(effectiveLogoSrc)}'/>`;
  const heroBrandVisual = `<img alt='${siteName} brand emblem' src='${escapeXml(effectiveLogoSrc)}'/>`;

  const sidebarCategoryLinks = DEFAULT_CATEGORY_NAMES.map(
    (cat) =>
      `          <li><a href='${escapeXml(encodeLabelHref(cat.name))}'>${escapeXml(
        cat.name
      )}</a></li>`
  ).join('\n');

  const collectionCards = [
    {
      label: 'MEN COLLECTION',
      cat: "Men's Fashion",
      bg: 'linear-gradient(135deg,#dce3ea,#eef2f6)',
    },
    {
      label: 'WOMEN COLLECTION',
      cat: "Women's Fashion",
      bg: 'linear-gradient(135deg,#f6e3e8,#fbf1f3)',
    },
    {
      label: 'ELECTRONICS',
      cat: 'Electronics',
      bg: 'linear-gradient(135deg,#e5e8ec,#f3f5f7)',
    },
    {
      label: 'HOME & LIVING',
      cat: 'Home & Living',
      bg: 'linear-gradient(135deg,#f4ebdd,#fbf7f0)',
    },
  ]
    .map(
      (col) =>
        `        <a class='sws-col-card' href='${escapeXml(
          encodeLabelHref(col.cat)
        )}' style='background:${col.bg};'>
          <span class='sws-col-vertical'>${escapeXml(col.label)}</span>
          <span class='sws-col-inner'>${escapeXml(col.cat)}</span>
        </a>`
    )
    .join('\n');

  const orgJsonLdObj: Record<string, string> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: jsonSafe(settings.siteName || BRAND_NAME),
    alternateName: jsonSafe(settings.tagline || BRAND_TAGLINE),
    url: jsonSafe(safeSiteUrl),
    email: jsonSafe(settings.contactEmail || ADMIN_EMAIL),
    areaServed: 'BD',
  };
  if (hasRealHostedLogo) {
    orgJsonLdObj.logo = jsonSafe(validHostedLogo);
  }

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' expr:dir='data:blog.languageDirection' expr:lang='data:blog.locale' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0' name='viewport'/>
  <meta content='${robots}' name='robots'/>

  <b:if cond='data:blog.metaDescription'>
    <meta expr:content='data:blog.metaDescription' name='description'/>
  <b:else/>
    <meta content='${seoDescription}' name='description'/>
  </b:if>

  <b:if cond='data:blog.canonicalUrl'>
    <link expr:href='data:blog.canonicalUrl' rel='canonical'/>
  </b:if>

  <link href='${escapeXml(effectiveLogoSrc)}' rel='icon' type='${hasRealHostedLogo ? 'image/jpeg' : 'image/webp'}'/>
  <link href='https://fonts.googleapis.com' rel='preconnect'/>
  <link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
  <link href='https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>

  <title><b:if cond='data:view.isHomepage'><data:blog.title/> &#8211; ${tagline}<b:else/><data:blog.pageTitle/></b:if></title>

  <!-- Open Graph Metadata -->
  <b:if cond='data:view.isPost'>
    <meta content='product' property='og:type'/>
  <b:else/>
    <meta content='website' property='og:type'/>
  </b:if>
  <meta expr:content='data:blog.title' property='og:site_name'/>
  <meta expr:content='data:blog.pageTitle' property='og:title'/>
  <b:if cond='data:blog.canonicalUrl'>
    <meta expr:content='data:blog.canonicalUrl' property='og:url'/>
  </b:if>
  <b:if cond='data:blog.metaDescription'>
    <meta expr:content='data:blog.metaDescription' property='og:description'/>
  <b:else/>
    <meta content='${seoDescription}' property='og:description'/>
  </b:if>
  <b:if cond='data:blog.postImageUrl'>
    <meta expr:content='data:blog.postImageUrl' property='og:image'/>
  <b:else/>
${ogLogoUrl ? `    <meta content='${ogLogoUrl}' property='og:image'/>` : `    <!-- Upload a hosted logo URL in Admin SEO Settings to set fallback og:image -->`}
  </b:if>

  <!-- Twitter Card Metadata -->
  <meta content='summary_large_image' name='twitter:card'/>
  <meta expr:content='data:blog.pageTitle' name='twitter:title'/>
  <b:if cond='data:blog.metaDescription'>
    <meta expr:content='data:blog.metaDescription' name='twitter:description'/>
  <b:else/>
    <meta content='${seoDescription}' name='twitter:description'/>
  </b:if>

  <!-- Organization & Website JSON-LD (No Fake Ratings or Reviews) -->
  <script type='application/ld+json'>
  ${JSON.stringify(orgJsonLdObj, null, 2)}
  </script>
  <script type='application/ld+json'>
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "${jsonSafe(settings.siteName || BRAND_NAME)}",
    "url": "${jsonSafe(safeSiteUrl)}",
    "inLanguage": "en-BD"
  }
  </script>

  <b:skin><![CDATA[
/*
-----------------------------------------------
Blogger Template Style
Name:     Shopping With Shila - Classic Ecommerce Edition
Designer: Shopping With Shila
Palette:  Orange, Dark Charcoal, White and Light Grey
Currency: BDT | Affiliate: Daraz Bangladesh
-----------------------------------------------

<Variable name="brandorange" description="Primary Orange" type="color" default="#e97d15" value="#e97d15"/>
<Variable name="brandorangedark" description="Hover Orange" type="color" default="#cf6a09" value="#cf6a09"/>
<Variable name="brandcharcoal" description="Header and Footer Charcoal" type="color" default="#333333" value="#333333"/>
<Variable name="brandgold" description="Logo Ring Gold" type="color" default="#c6ac66" value="#c6ac66"/>
<Variable name="pagebg" description="Page Background" type="color" default="#f4f4f4" value="#f4f4f4"/>
<Variable name="textprimary" description="Primary Text" type="color" default="#222222" value="#222222"/>
*/

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: $(pagebg);
  color: $(textprimary);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
img { max-width: 100%; height: auto; display: block; }

/* Suppress leftover Attribution badge from prior Blogger themes */
#Attribution1, .widget.Attribution { display: none !important; }

.sws-container {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Row 1: Top Orange Utility Bar */
.sws-topbar {
  background: $(brandorange);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 7px 0;
}
.sws-topbar-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* Row 2: Dark Charcoal Brand & Nav Header */
.sws-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: $(brandcharcoal);
  color: #ffffff;
  border-bottom: 1px solid #242424;
}
.sws-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 64px;
}
.sws-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.sws-logo-img {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid $(brandgold);
}
.sws-logo-svg {
  width: 40px;
  height: 40px;
  display: block;
  flex-shrink: 0;
}
.sws-brand-title {
  font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}
.sws-nav-list {
  display: flex;
  align-items: center;
  gap: 22px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.sws-nav-list a:hover { color: $(brandorange); }
.sws-admin-btn {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  background: $(brandorange);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.15s ease;
}
.sws-admin-btn:hover { background: $(brandorangedark); }

/* Row 3: White Search Strip */
.sws-search-strip {
  background: #ffffff;
  border-bottom: 1px solid #e5e5e5;
}
.sws-search-row {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 10px 0;
}
.sws-cat-toggle {
  width: 250px;
  flex-shrink: 0;
  background: $(brandorange);
  color: #ffffff;
  border: 0;
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}
.sws-search-form {
  flex: 1;
  max-width: 640px;
  position: relative;
  display: flex;
}
.sws-search-input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid #d4d4d4;
  border-right: 0;
  font-size: 14px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  outline: none;
}
.sws-search-input:focus { border-color: $(brandorange); }
.sws-search-btn {
  padding: 10px 22px;
  background: $(brandorange);
  color: #ffffff;
  border: 0;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.sws-search-btn:hover { background: $(brandorangedark); }
.sws-search-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #d4d4d4;
  border-top: 0;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
  display: none;
  z-index: 60;
}
.sws-search-result {
  display: block;
  padding: 10px 14px;
  border-bottom: 1px solid #eaeaea;
  font-size: 13px;
}
.sws-search-result:hover { background: #fff3e6; }

/* Row 4: Orange Hero Band with Attached Vertical Left Categories */
.sws-hero {
  background: linear-gradient(90deg, #e67b11 0%, #ee8819 55%, #f39620 100%);
  position: relative;
  overflow: hidden;
}
.sws-hero-layout {
  display: flex;
  align-items: stretch;
  gap: 0;
}
.sws-cat-sidebar {
  width: 250px;
  flex-shrink: 0;
  background: #ffffff;
  border-left: 1px solid #e5e5e5;
  border-right: 1px solid #e5e5e5;
  border-bottom: 1px solid #e5e5e5;
  margin-bottom: 20px;
}
.sws-cat-sidebar ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.sws-cat-sidebar li {
  border-bottom: 1px solid #eaeaea;
}
.sws-cat-sidebar li:last-child { border-bottom: 0; }
.sws-cat-sidebar a {
  display: block;
  padding: 13px 18px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: $(brandcharcoal);
}
.sws-cat-sidebar a:hover {
  background: #fff8f0;
  color: $(brandorange);
}
.sws-hero-main {
  flex: 1;
  display: grid;
  grid-template-columns: 1.25fr 0.75fr;
  gap: 28px;
  align-items: center;
  padding: 44px 0 44px 42px;
}
.sws-hero-kicker {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 10px;
}
.sws-hero-title {
  font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif;
  font-size: 52px;
  font-weight: 700;
  line-height: 1.08;
  color: #ffffff;
  margin: 0 0 18px;
}
.sws-hero-cta {
  display: inline-block;
  padding: 12px 28px;
  background: $(brandcharcoal);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.sws-hero-cta:hover { background: #1f1f1f; }
.sws-hero-logo-ring {
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: #ffffff;
  padding: 8px;
  border: 4px solid $(brandgold);
  margin: 0 auto;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
}
.sws-hero-logo-ring img,
.sws-hero-svg {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

/* Row 5: 4-Column Collection Showcase Strip */
.sws-col-section {
  background: #ffffff;
  padding: 30px 0;
}
.sws-col-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}
.sws-col-card {
  position: relative;
  aspect-ratio: 1 / 1;
  border: 1px solid #e5e5e5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: 42px;
  overflow: hidden;
}
.sws-col-vertical {
  position: absolute;
  left: 0;
  top: 20px;
  bottom: 0;
  width: 38px;
  background: #ffffff;
  color: $(brandcharcoal);
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.sws-col-inner {
  font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif;
  font-size: 22px;
  font-weight: 700;
  text-transform: uppercase;
  color: $(brandcharcoal);
  text-align: center;
  padding: 0 12px;
}

/* Product Grid */
.sws-section { padding: 38px 0; }
.sws-section-head {
  border-bottom: 2px solid $(brandcharcoal);
  padding-bottom: 8px;
  margin-bottom: 22px;
}
.sws-section-title {
  font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif;
  font-size: 28px;
  font-weight: 700;
  text-transform: uppercase;
  margin: 0;
}
.sws-post-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}
.sws-product-card {
  background: #ffffff;
  border: 1px solid #e5e5e5;
  display: flex;
  flex-direction: column;
}
.sws-card-media {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #f7f7f7;
  overflow: hidden;
}
.sws-card-media img { width: 100%; height: 100%; object-fit: cover; }
.sws-discount-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  background: $(brandorange);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
}
.sws-card-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.sws-card-cat {
  font-size: 11px;
  text-transform: uppercase;
  color: #666666;
  margin-bottom: 4px;
}
.sws-card-title {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.sws-price-box {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 12px;
  font-variant-numeric: tabular-nums;
}
.sws-price-current { font-size: 16px; font-weight: 700; color: $(brandorange); }
.sws-price-original { font-size: 12px; color: #777777; text-decoration: line-through; }
.sws-card-actions {
  margin-top: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.sws-btn-outline, .sws-buy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 10px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.sws-btn-outline { border: 1px solid $(brandcharcoal); color: $(brandcharcoal); }
.sws-buy-btn { background: $(brandorange); color: #ffffff; border: 1px solid $(brandorange); }
.sws-buy-btn:hover { background: $(brandorangedark); }
.sws-empty-catalog {
  background: #ffffff;
  border: 1px solid #e5e5e5;
  padding: 36px 24px;
  text-align: center;
  color: #5c5c5c;
}

/* Detail Page */
.sws-breadcrumb { font-size: 12px; color: #5c5c5c; margin-bottom: 14px; }
.sws-article { background: #ffffff; border: 1px solid #e5e5e5; padding: 26px; }
.sws-article-title { font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif; font-size: 32px; margin: 0 0 12px; }
.sws-product-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin: 16px 0; }
.sws-disclosure-box {
  background: #ffffff;
  border: 1px solid #e5e5e5;
  padding: 14px 18px;
  font-size: 12px;
  color: #5c5c5c;
  margin-top: 24px;
}
.sws-pager { display: flex; justify-content: center; gap: 12px; margin-top: 24px; }
.sws-pager a { padding: 9px 18px; background: #ffffff; border: 1px solid #e5e5e5; font-size: 12px; font-weight: 700; text-transform: uppercase; }

/* Newsletter */
.sws-newsletter { background: $(brandorange); color: #ffffff; padding: 34px 0; text-align: center; }
.sws-newsletter-form { display: flex; max-width: 460px; margin: 14px auto 0; gap: 8px; }
.sws-newsletter-input { flex: 1; padding: 10px 14px; border: 0; font-size: 14px; }
.sws-newsletter-btn { padding: 10px 20px; background: $(brandcharcoal); color: #ffffff; border: 0; font-size: 12px; font-weight: 700; text-transform: uppercase; cursor: pointer; }

/* Footer */
.sws-footer { background: $(brandcharcoal); color: #d8d8d8; padding: 40px 0 22px; }
.sws-footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 26px; }
.sws-footer h3 { font-family: 'Barlow Condensed', 'Plus Jakarta Sans', sans-serif; font-size: 18px; text-transform: uppercase; color: #ffffff; margin: 0 0 12px; }
.sws-footer ul { margin: 0; padding: 0; list-style: none; }
.sws-footer li { margin-bottom: 7px; font-size: 12px; }
.sws-footer a:hover { color: $(brandorange); }
.sws-footer-bottom { margin-top: 26px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.12); font-size: 12px; color: #a8a8a8; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }

/* Keep optional promo banner widgets clean when placed below catalog */
.sws-promo-section .widget { margin-top: 20px; }

@media (max-width: 1024px) {
  .sws-col-grid, .sws-post-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sws-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sws-hero-main { grid-template-columns: 1fr; text-align: center; padding: 34px 20px; }
  .sws-hero-title { font-size: 40px; }
}
@media (max-width: 768px) {
  .sws-search-row { flex-wrap: wrap; }
  .sws-cat-toggle, .sws-cat-sidebar { width: 100%; }
  .sws-hero-layout { flex-direction: column; }
  .sws-nav-list { display: none; }
  .sws-footer-grid { grid-template-columns: 1fr; }
  .sws-newsletter-form { flex-direction: column; }
}
@media (max-width: 480px) {
  .sws-col-grid, .sws-post-grid { grid-template-columns: 1fr; }
}
  ]]></b:skin>

  <b:template-skin><![CDATA[
    body#layout .sws-header,
    body#layout .sws-topbar,
    body#layout .sws-search-strip,
    body#layout .sws-hero,
    body#layout .sws-col-section {
      position: static;
    }
    body#layout .section {
      margin: 10px 0;
      padding: 10px;
      border: 1px dashed #999999;
      background: #ffffff;
    }
  ]]></b:template-skin>

  <b:defaultmarkups>
    <b:defaultmarkup type='Common'>
      <b:includable id='widgetNotAvailableInPreview'>
        <div class='sws-preview-note'>Preview unavailable in layout editor.</div>
      </b:includable>
    </b:defaultmarkup>
  </b:defaultmarkups>
</head>
<body>
  <div class='sws-topbar'>
    <div class='sws-container sws-topbar-inner'>
      <span>Welcome to ${siteName} &#183; Daraz Bangladesh Affiliate Store</span>
      <span>${tagline} &#183; BDT</span>
    </div>
  </div>

  <header class='sws-header'>
    <div class='sws-container sws-header-row'>
      <a class='sws-brand' expr:href='data:blog.homepageUrl'>
        ${headerBrandVisual}
        <span class='sws-brand-title'>${siteName}</span>
      </a>
      <nav aria-label='Main navigation' style='display:flex;align-items:center;gap:18px;'>
        <ul class='sws-nav-list'>
          <li><a expr:href='data:blog.homepageUrl'>Home</a></li>
          <li><a href='/search/label/Flash%20Deals'>Flash Deals</a></li>
          <li><a href='/search/label/Trending%20Products'>Trending</a></li>
          <li><a href='/search/label/New%20Arrivals'>New Arrivals</a></li>
        </ul>
        <a class='sws-admin-btn' href='${adminPanelHref}' rel='noopener noreferrer' target='_blank' title='Admin Panel — Google Sign-In for ${contactEmail}'>Admin Login</a>
      </nav>
    </div>
  </header>

  <div class='sws-search-strip'>
    <div class='sws-container sws-search-row'>
      <button class='sws-cat-toggle' id='sws-cat-btn' type='button'>
        <span>&#9776; Categories</span>
        <span>&#9662;</span>
      </button>
      <form action='/search' class='sws-search-form' method='get' role='search'>
        <input aria-label='Search Products' autocomplete='off' class='sws-search-input' id='sws-live-search' name='q' placeholder='Search Products' type='search'/>
        <button class='sws-search-btn' type='submit'>Search</button>
        <div class='sws-search-dropdown' id='sws-search-results'></div>
      </form>
    </div>
  </div>

  <!-- Show Hero + Category Sidebar + 4-Column Collection Strip on homepage, index, and preview -->
  <b:if cond='data:view.isMultipleItems'>
    <section class='sws-hero'>
      <div class='sws-container sws-hero-layout'>
        <aside class='sws-cat-sidebar' id='sws-cat-sidebar'>
          <ul>
${sidebarCategoryLinks}
          </ul>
        </aside>
        <div class='sws-hero-main'>
          <div>
            <p class='sws-hero-kicker'>${tagline} &#183; BDT</p>
            <h1 class='sws-hero-title'>Curated Daraz Deals for Every Home in Bangladesh</h1>
            <a class='sws-hero-cta' href='#sws-catalog'>Shop Now</a>
          </div>
          <div class='sws-hero-logo-ring'>
            ${heroBrandVisual}
          </div>
        </div>
      </div>
    </section>

    <section class='sws-col-section'>
      <div class='sws-container'>
        <div class='sws-col-grid'>
${collectionCards}
        </div>
      </div>
    </section>
  </b:if>

  <main class='sws-section' id='sws-catalog'>
    <div class='sws-container'>
      <b:if cond='data:view.isMultipleItems'>
        <div class='sws-section-head'>
          <h2 class='sws-section-title'>Featured Products &amp; Deals</h2>
        </div>
      </b:if>

      <b:section class='sws-main-section' id='main-products' maxwidgets='1' name='Product Posts' showaddelement='no'>
        <b:widget id='Blog1' locked='true' title='Blog Posts' type='Blog' version='2' visible='true'>
          <b:includable id='main' var='top'>
            <b:if cond='data:view.isMultipleItems'>
              <b:if cond='data:posts.empty'>
                <div class='sws-empty-catalog'>
                  <h3 style='margin:0 0 8px;color:#222222;'>Ready for Your Products</h3>
                  <p style='margin:0;font-size:13px;'>Publish Daraz Bangladesh product posts in Blogger (or via the Shopping With Shila Admin Dashboard) to display them here.</p>
                </div>
              <b:else/>
                <div class='sws-post-grid'>
                  <b:loop values='data:posts' var='post'>
                    <article class='sws-product-card' expr:data-post-id='data:post.id'>
                      <a class='sws-card-media' expr:href='data:post.url'>
                        <b:if cond='data:post.featuredImage'>
                          <img expr:alt='data:post.title' expr:src='data:post.featuredImage' loading='lazy'/>
                        </b:if>
                      </a>
                      <div class='sws-card-body'>
                        <b:if cond='data:post.labels'>
                          <b:loop index='idx' values='data:post.labels' var='label'>
                            <b:if cond='data:idx == 0'>
                              <span class='sws-card-cat'><data:label.name/></span>
                            </b:if>
                          </b:loop>
                        </b:if>
                        <h3 class='sws-card-title'><a expr:href='data:post.url'><data:post.title/></a></h3>
                        <div class='sws-price-box sws-card-price-slot'>
                          <span class='sws-price-current'>Check price on Daraz</span>
                        </div>
                        <div class='sws-card-actions'>
                          <a class='sws-btn-outline' expr:href='data:post.url'>Details</a>
                          <a class='sws-buy-btn sws-card-buy-slot' expr:href='data:post.url' rel='sponsored nofollow noopener' target='_blank'>Buy Now</a>
                        </div>
                        <div class='sws-hidden-raw' style='display:none;'><data:post.body/></div>
                      </div>
                    </article>
                  </b:loop>
                </div>
                <b:include name='swsPager'/>
              </b:if>
            <b:else/>
              <b:loop values='data:posts' var='post'>
                <nav aria-label='Breadcrumb' class='sws-breadcrumb'>
                  <a expr:href='data:blog.homepageUrl'>Home</a>
                  <b:if cond='data:post.labels'>
                    <b:loop index='idx' values='data:post.labels' var='label'>
                      <b:if cond='data:idx == 0'>
                        <span> / </span>
                        <a expr:href='data:label.url'><data:label.name/></a>
                      </b:if>
                    </b:loop>
                  </b:if>
                  <span> / </span>
                  <span><data:post.title/></span>
                </nav>
                <article class='sws-article'>
                  <h1 class='sws-article-title'><data:post.title/></h1>
                  <div class='sws-post-body'><data:post.body/></div>
                </article>
              </b:loop>
            </b:if>
          </b:includable>

          <b:includable id='swsPager'>
            <div class='sws-pager'>
              <b:if cond='data:newerPageUrl'>
                <a expr:href='data:newerPageUrl'>&#8592; Newer Products</a>
              </b:if>
              <b:if cond='data:olderPageUrl'>
                <a expr:href='data:olderPageUrl'>Older Products &#8594;</a>
              </b:if>
            </div>
          </b:includable>
        </b:widget>
      </b:section>

      <div class='sws-disclosure-box'>${disclosure}</div>

      <!-- Optional extra promotional widgets sit cleanly below the main catalog so legacy widgets never push the Hero off-screen -->
      <b:section class='sws-promo-section' id='sws-extra-banners' name='Optional Extra Banners' showaddelement='yes'/>
    </div>
  </main>

  <section class='sws-newsletter'>
    <div class='sws-container'>
      <h2 class='sws-section-title' style='color:#ffffff;'>Subscribe for Fresh Daraz Deals</h2>
      <form action='/search' class='sws-newsletter-form' method='get'>
        <input class='sws-newsletter-input' name='q' placeholder='Search or explore latest deals...' type='text'/>
        <button class='sws-newsletter-btn' type='submit'>Explore</button>
      </form>
    </div>
  </section>

  <footer class='sws-footer'>
    <div class='sws-container'>
      <div class='sws-footer-grid'>
        <div>
          <h3>${siteName}</h3>
          <p style='font-size:12px;color:#bdbdbd;margin:0 0 8px;'>${seoDescription}</p>
          <p style='font-size:12px;color:#a8a8a8;margin:0;'>Contact: ${contactEmail}</p>
        </div>
        <div>
          <h3>Categories</h3>
          <ul>
            <li><a href='/search/label/Women%27s%20Fashion'>Women&#39;s Fashion</a></li>
            <li><a href='/search/label/Men%27s%20Fashion'>Men&#39;s Fashion</a></li>
            <li><a href='/search/label/Electronics'>Electronics</a></li>
            <li><a href='/search/label/Beauty%20%26%20Personal%20Care'>Beauty &amp; Personal Care</a></li>
          </ul>
        </div>
        <div>
          <h3>Home &amp; Family</h3>
          <ul>
            <li><a href='/search/label/Home%20%26%20Living'>Home &amp; Living</a></li>
            <li><a href='/search/label/Baby%20%26%20Kids'>Baby &amp; Kids</a></li>
            <li><a href='/search/label/Pet%20Supplies'>Pet Supplies</a></li>
          </ul>
        </div>
        <div>
          <h3>Pages</h3>
          <b:section class='sws-footer-pages' id='footer-pages' name='Footer Pages' showaddelement='yes'>
            <b:widget id='PageList1' locked='false' title='Pages' type='PageList' version='2' visible='true'>
              <b:includable id='main'>
                <ul>
                  <b:loop values='data:links' var='link'>
                    <li><a expr:href='data:link.href'><data:link.title/></a></li>
                  </b:loop>
                </ul>
              </b:includable>
            </b:widget>
          </b:section>
        </div>
      </div>
      <div class='sws-footer-bottom'>
        <span>&#169; <span id='sws-year'>2026</span> ${siteName}. All rights reserved.</span>
        <span>
          <a href='${adminPanelHref}' rel='noopener noreferrer' style='color:#f3a154;font-weight:600;' target='_blank'>Admin Panel (Google Sign-In)</a>
          &#160;&#183;&#160;Affiliate partner: Daraz Bangladesh &#183; Currency: BDT
        </span>
      </div>
    </div>
  </footer>

  <script type='text/javascript'>
  //<![CDATA[
  (function() {
    var yearEl = document.getElementById('sws-year');
    if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

    var catBtn = document.getElementById('sws-cat-btn');
    var catSidebar = document.getElementById('sws-cat-sidebar');
    if (catBtn && catSidebar) {
      catBtn.addEventListener('click', function() {
        var hidden = catSidebar.style.display === 'none';
        catSidebar.style.display = hidden ? 'block' : 'none';
      });
    }

    document.querySelectorAll('.sws-product-card').forEach(function(card) {
      var raw = card.querySelector('.sws-hidden-raw');
      if (!raw) return;
      var metaNode = raw.querySelector('.sws-product-post');
      if (!metaNode) return;

      var affUrl = metaNode.getAttribute('data-affiliate-url') || '';
      var price = Number(metaNode.getAttribute('data-price') || 0);
      var orig = Number(metaNode.getAttribute('data-original-price') || 0);
      var disc = Number(metaNode.getAttribute('data-discount') || 0);

      var priceSlot = card.querySelector('.sws-card-price-slot');
      if (priceSlot && price > 0) {
        var html = '<span class="sws-price-current">\u09F3' + price.toLocaleString('en-BD') + '</span>';
        if (orig > price) {
          html += '<span class="sws-price-original">\u09F3' + orig.toLocaleString('en-BD') + '</span>';
        }
        priceSlot.innerHTML = html;
      }

      if (disc > 0) {
        var media = card.querySelector('.sws-card-media');
        if (media && !media.querySelector('.sws-discount-badge')) {
          var badge = document.createElement('span');
          badge.className = 'sws-discount-badge';
          badge.textContent = '-' + disc + '%';
          media.appendChild(badge);
        }
      }

      var buyBtn = card.querySelector('.sws-card-buy-slot');
      if (buyBtn && affUrl.indexOf('https://') === 0) {
        buyBtn.setAttribute('href', affUrl);
        buyBtn.setAttribute('rel', 'sponsored nofollow noopener');
        buyBtn.setAttribute('target', '_blank');
      }
    });

    var input = document.getElementById('sws-live-search');
    var dropdown = document.getElementById('sws-search-results');
    var timer = null;
    if (input && dropdown) {
      input.addEventListener('input', function() {
        var q = input.value.trim();
        clearTimeout(timer);
        if (q.length < 2) {
          dropdown.style.display = 'none';
          dropdown.innerHTML = '';
          return;
        }
        timer = setTimeout(function() {
          fetch('/feeds/posts/summary?alt=json&max-results=6&q=' + encodeURIComponent(q))
            .then(function(r) { return r.json(); })
            .then(function(data) {
              var entries = (data.feed && data.feed.entry) ? data.feed.entry : [];
              dropdown.innerHTML = '';
              if (!entries.length) {
                var empty = document.createElement('div');
                empty.className = 'sws-search-result';
                empty.textContent = 'No matching products found.';
                dropdown.appendChild(empty);
                dropdown.style.display = 'block';
                return;
              }
              entries.forEach(function(entry) {
                var title = entry.title ? entry.title.$t : 'Product';
                var href = '#';
                if (entry.link) {
                  for (var i = 0; i < entry.link.length; i++) {
                    if (entry.link[i].rel === 'alternate') { href = entry.link[i].href; break; }
                  }
                }
                var a = document.createElement('a');
                a.className = 'sws-search-result';
                a.setAttribute('href', href);
                a.textContent = title;
                dropdown.appendChild(a);
              });
              dropdown.style.display = 'block';
            })
            .catch(function() { dropdown.style.display = 'none'; });
        }, 250);
      });
    }
  })();
  //]]>
  </script>
</body>
</html>
`;
}

export function validateBloggerXml(xml: string): ThemeValidationResult {
  const errors: string[] = [];
  const lines = xml.split('\n').length;
  const sizeKb = Math.round((new Blob([xml]).size / 1024) * 10) / 10;
  const sections = (xml.match(/<b:section\b/g) || []).length;
  const widgets = (xml.match(/<b:widget\b/g) || []).length;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'application/xml');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) {
      errors.push(parseErr.textContent?.trim() || 'XML parsing failed.');
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Unable to parse XML.');
  }

  if (!xml.includes('<b:skin>')) errors.push('Missing required <b:skin> block.');
  if (!xml.includes('<b:template-skin>')) {
    errors.push('Missing <b:template-skin> block required for Blogger Layouts v3.');
  }
  if (!xml.includes('<b:defaultmarkups>')) {
    errors.push('Missing <b:defaultmarkups> block required for Blogger Layouts v3.');
  }
  if (sections < 1) errors.push('Missing required <b:section> elements.');
  if (widgets < 1) errors.push('Missing required <b:widget> elements.');
  if (/values='[^']*\blimit\b/.test(xml)) {
    errors.push('Invalid <b:loop> limit operator detected.');
  }
  if (/<div\b[^>]*\/>/.test(xml)) {
    errors.push('Self-closing <div/> detected (breaks Blogger HTML rendering).');
  }
  if (xml.includes('YOUR_BLOG_HOSTED_LOGO_URL')) {
    errors.push('Placeholder logo URL detected.');
  }
  if (!xml.includes('sws-admin-btn')) {
    errors.push('Missing Admin Login button linking to the Google Sign-In Admin Panel.');
  }
  if (!xml.includes("rel='sponsored nofollow noopener'")) {
    errors.push('Affiliate link rel="sponsored nofollow noopener" attribute missing.');
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: { sizeKb, sections, widgets, lines },
  };
}
