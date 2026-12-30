import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Save, Send, X } from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  COLLECTION_OPTIONS,
  DEFAULT_CATEGORY_NAMES,
  LIMITS,
  type AvailabilityStatus,
  type CategoryRecord,
  type ProductCollection,
  type ProductRecord,
} from '../types/store';
import {
  calcDiscountPercent,
  isLikelyDarazUrl,
  safeHttpsUrl,
  slugify,
} from '../lib/validation';
import { SafeProductImage } from './BrandPrimitives';

export interface ProductFormValues {
  title: string;
  slug: string;
  description: string;
  specificationsText: string;
  imagesText: string;
  imageAlt: string;
  colorsText: string;
  originalPrice: string;
  discountedPrice: string;
  category: string;
  collection: ProductCollection;
  labelsText: string;
  brand: string;
  affiliateUrl: string;
  availability: AvailabilityStatus;
  seoTitle: string;
  seoDescription: string;
  bloggerPostId: string;
  bloggerPostUrl: string;
  published: boolean;
}

const EMPTY_FORM: ProductFormValues = {
  title: '',
  slug: '',
  description: '',
  specificationsText: '',
  imagesText: '',
  imageAlt: '',
  colorsText: '',
  originalPrice: '0',
  discountedPrice: '0',
  category: "Women's Fashion",
  collection: 'New Arrivals',
  labelsText: '',
  brand: '',
  affiliateUrl: '',
  availability: 'Check on Daraz',
  seoTitle: '',
  seoDescription: '',
  bloggerPostId: '',
  bloggerPostUrl: '',
  published: true,
};

function toFormValues(product?: Partial<ProductRecord> | null): ProductFormValues {
  if (!product) return EMPTY_FORM;
  return {
    title: product.title ?? '',
    slug: product.slug ?? '',
    description: product.description ?? '',
    specificationsText: (product.specifications ?? []).join('\n'),
    imagesText: (product.images ?? []).join('\n'),
    imageAlt: product.imageAlt ?? '',
    colorsText: (product.colors ?? []).join(', '),
    originalPrice: String(product.originalPrice ?? 0),
    discountedPrice: String(product.discountedPrice ?? 0),
    category: product.category ?? "Women's Fashion",
    collection: (product.collection as ProductCollection) ?? 'Standard',
    labelsText: (product.labels ?? []).join(', '),
    brand: product.brand ?? '',
    affiliateUrl: product.affiliateUrl ?? '',
    availability: (product.availability as AvailabilityStatus) ?? 'Check on Daraz',
    seoTitle: product.seoTitle ?? '',
    seoDescription: product.seoDescription ?? '',
    bloggerPostId: product.bloggerPostId ?? '',
    bloggerPostUrl: product.bloggerPostUrl ?? '',
    published: product.published ?? true,
  };
}

export function AdminProductForm({
  editingProduct,
  categories,
  bloggerReady,
  busy,
  onSave,
  onCancel,
}: {
  editingProduct: Partial<ProductRecord> | null;
  categories: CategoryRecord[];
  bloggerReady: boolean;
  busy: boolean;
  onSave: (
    payload: Omit<
      ProductRecord,
      'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'
    >,
    syncToBlogger: boolean
  ) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<ProductFormValues>(() => toFormValues(editingProduct));
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(toFormValues(editingProduct));
    setError('');
  }, [editingProduct]);

  const categoryChoices =
    categories.length > 0
      ? categories.map((c) => c.name)
      : DEFAULT_CATEGORY_NAMES.map((c) => c.name);

  const imageLines = form.imagesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, LIMITS.imageMaxItems);

  const origNum = Number(form.originalPrice) || 0;
  const discNum = Number(form.discountedPrice) || 0;
  const liveDiscount = calcDiscountPercent(origNum, discNum);
  const safeAff = safeHttpsUrl(form.affiliateUrl);
  const isDaraz = isLikelyDarazUrl(form.affiliateUrl);

  const buildPayload = () => {
    const title = form.title.trim();
    if (title.length < 2) {
      throw new Error('Product title must be at least 2 characters.');
    }
    if (!safeHttpsUrl(form.affiliateUrl)) {
      throw new Error('Please enter a valid https:// Daraz affiliate URL.');
    }

    return {
      title,
      slug: slugify(form.slug || title, LIMITS.slugMax),
      description: form.description.trim(),
      specifications: form.specificationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.specMaxItems),
      images: imageLines,
      imageAlt: (form.imageAlt.trim() || title).slice(0, LIMITS.altMaxLen),
      colors: form.colorsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.colorMaxItems),
      originalPrice: Math.max(0, origNum),
      discountedPrice: Math.max(0, discNum),
      category: form.category,
      collection: form.collection,
      labels: form.labelsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.labelMaxItems),
      brand: form.brand.trim().slice(0, LIMITS.brandMaxLen),
      affiliateUrl: form.affiliateUrl.trim(),
      availability: form.availability,
      seoTitle: (form.seoTitle.trim() || title).slice(0, LIMITS.seoTitleMax),
      seoDescription: form.seoDescription.trim().slice(0, LIMITS.seoDescMax),
      bloggerPostId: form.bloggerPostId.trim(),
      bloggerPostUrl: form.bloggerPostUrl.trim(),
      published: form.published,
    };
  };

  const handleSubmit = async (e: FormEvent, syncToBlogger: boolean) => {
    e.preventDefault();
    setError('');
    try {
      const payload = buildPayload();
      await onSave(payload, syncToBlogger);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  return (
    <form
      onSubmit={(e) => handleSubmit(e, false)}
      className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-6"
    >
      <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#222222]">
            {editingProduct?.id ? 'Edit Product' : 'Add New Product'}
          </h2>
          <p className="text-xs text-[#5C5C5C] mt-0.5">
            Enter verified prices in BDT (৳) and authentic Daraz Bangladesh affiliate URLs only.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-lg text-[#5C5C5C] hover:bg-[#F4F4F4] hover:text-[#222222] cursor-pointer"
          aria-label="Close form"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FFF3E6] border border-[#F2CBA5] text-xs text-[#CF6A09]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Product Title *
          </label>
          <input
            type="text"
            required
            maxLength={LIMITS.titleMax}
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                title: e.target.value,
                slug: prev.slug ? prev.slug : slugify(e.target.value),
              }))
            }
            placeholder="e.g., Cotton Printed Three-Piece Set"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            URL Slug
          </label>
          <input
            type="text"
            maxLength={LIMITS.slugMax}
            value={form.slug}
            onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
            placeholder="cotton-printed-three-piece"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm font-mono focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Daraz Bangladesh Affiliate URL (https://) *
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              required
              maxLength={LIMITS.urlMaxLen}
              value={form.affiliateUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, affiliateUrl: e.target.value }))}
              placeholder="https://s.daraz.com.bd/s.XXXXX"
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
            />
            {safeAff && (
              <a
                href={safeAff}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-xs font-medium text-[#222222] hover:border-[#C6AC66] whitespace-nowrap"
              >
                Test Link
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {form.affiliateUrl && (
            <p className="text-xs mt-1 text-[#5C5C5C]">
              {!safeAff
                ? 'Must start with https:// to pass security checks.'
                : isDaraz
                  ? 'Verified HTTPS Daraz hostname detected. Will render with rel="sponsored nofollow noopener".'
                  : 'Valid HTTPS URL (note: hostname does not contain "daraz").'}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Original Price (BDT ৳, 0 if unknown)
          </label>
          <input
            type="number"
            min={0}
            max={10000000}
            value={form.originalPrice}
            onChange={(e) => setForm((prev) => ({ ...prev, originalPrice: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm tabular-nums focus:outline-none focus:border-[#E97D15]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Discounted Price (BDT ৳, 0 = Check on Daraz)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={0}
              max={10000000}
              value={form.discountedPrice}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountedPrice: e.target.value }))
              }
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm tabular-nums focus:outline-none focus:border-[#E97D15]"
            />
            {liveDiscount > 0 && (
              <span className="text-xs font-bold text-[#E97D15] tabular-nums shrink-0">
                -{liveDiscount}% off
              </span>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm bg-white focus:outline-none focus:border-[#E97D15]"
          >
            {categoryChoices.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Homepage Collection
          </label>
          <select
            value={form.collection}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                collection: e.target.value as ProductCollection,
              }))
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm bg-white focus:outline-none focus:border-[#E97D15]"
          >
            {COLLECTION_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Availability Status
          </label>
          <select
            value={form.availability}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                availability: e.target.value as AvailabilityStatus,
              }))
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm bg-white focus:outline-none focus:border-[#E97D15]"
          >
            {AVAILABILITY_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">Brand</label>
          <input
            type="text"
            maxLength={LIMITS.brandMaxLen}
            value={form.brand}
            onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))}
            placeholder="e.g., Aarong / Xiaomi / Local"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Available Colors (comma separated)
          </label>
          <input
            type="text"
            value={form.colorsText}
            onChange={(e) => setForm((prev) => ({ ...prev, colorsText: e.target.value }))}
            placeholder="Dusty Rose, Ivory, Navy"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Blogger Labels (comma separated)
          </label>
          <input
            type="text"
            value={form.labelsText}
            onChange={(e) => setForm((prev) => ({ ...prev, labelsText: e.target.value }))}
            placeholder="Eid Collection, Cotton, Best Value"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Product Image URLs (one https:// URL per line, max 10)
          </label>
          <textarea
            rows={3}
            value={form.imagesText}
            onChange={(e) => setForm((prev) => ({ ...prev, imagesText: e.target.value }))}
            placeholder="https://..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm font-mono focus:outline-none focus:border-[#E97D15]"
          />
          {imageLines.length > 0 && (
            <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
              {imageLines.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="w-16 h-16 rounded-md overflow-hidden border border-[#E5E5E5] shrink-0"
                >
                  <SafeProductImage src={url} alt={`Preview ${idx + 1}`} titleFallback={`#${idx + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Primary Image ALT Text
          </label>
          <input
            type="text"
            maxLength={LIMITS.altMaxLen}
            value={form.imageAlt}
            onChange={(e) => setForm((prev) => ({ ...prev, imageAlt: e.target.value }))}
            placeholder="Descriptive ALT text for SEO & accessibility"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Product Description
          </label>
          <textarea
            rows={4}
            maxLength={LIMITS.descriptionMax}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Clear, accurate product details without fabricated claims..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            Specifications (one per line)
          </label>
          <textarea
            rows={3}
            value={form.specificationsText}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, specificationsText: e.target.value }))
            }
            placeholder={'Material: 100% Cotton\nOrigin: Bangladesh'}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            SEO Title
          </label>
          <input
            type="text"
            maxLength={LIMITS.seoTitleMax}
            value={form.seoTitle}
            onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
            placeholder="Concise search title (30–60 chars)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#222222] mb-1">
            SEO Meta Description
          </label>
          <input
            type="text"
            maxLength={LIMITS.seoDescMax}
            value={form.seoDescription}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, seoDescription: e.target.value }))
            }
            placeholder="120–160 character summary for Google Search"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4D4D4] text-sm focus:outline-none focus:border-[#E97D15]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5E5E5]">
        <label className="inline-flex items-center gap-2 text-sm text-[#222222] cursor-pointer">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
            className="w-4 h-4 accent-[#E97D15]"
          />
          <span>Published (visible on public storefront)</span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2.5 rounded-lg border border-[#D4D4D4] text-sm font-medium text-[#222222] hover:bg-[#F4F4F4] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#333333] text-white text-sm font-semibold hover:bg-[#1F1F1F] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Product
          </button>
          {bloggerReady && (
            <button
              type="button"
              disabled={busy}
              onClick={(e) => handleSubmit(e, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {form.bloggerPostId ? 'Save & Update Blogger' : 'Save & Publish to Blogger'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
