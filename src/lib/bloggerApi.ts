import type { BloggerBlog, BloggerPost, ProductRecord } from '../types/store';
import { calcDiscountPercent, escapeHtml, formatBdt, safeHttpsUrl, safeImageUrl, slugify } from './validation';

const BLOGGER_API_BASE = 'https://www.googleapis.com/blogger/v3';

export class BloggerAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function bloggerFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${BLOGGER_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!response.ok) {
    let msg = `Blogger API request failed (${response.status}).`;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        msg = errBody.error.message;
      }
    } catch {
      // Keep default status message
    }
    throw new BloggerAuthError(msg, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function fetchUserBlogs(accessToken: string): Promise<BloggerBlog[]> {
  const data = await bloggerFetch<{ items?: BloggerBlog[] }>(
    '/users/self/blogs',
    accessToken
  );
  return data.items ?? [];
}

export async function fetchBlogPosts(
  accessToken: string,
  blogId: string,
  maxResults: number = 30
): Promise<BloggerPost[]> {
  const safeId = encodeURIComponent(blogId.trim());
  const data = await bloggerFetch<{ items?: BloggerPost[] }>(
    `/blogs/${safeId}/posts?maxResults=${Math.min(50, Math.max(1, maxResults))}&fetchBodies=true`,
    accessToken
  );
  return data.items ?? [];
}

export function formatProductAsBloggerHtml(
  product: Omit<ProductRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'>,
  affiliateDisclosure: string
): string {
  const discount = calcDiscountPercent(product.originalPrice, product.discountedPrice);
  const safeAffiliate = safeHttpsUrl(product.affiliateUrl);
  const safeImages = product.images.map(safeImageUrl).filter(Boolean);
  const primaryImage = safeImages[0] ?? '';

  const structuredMeta = {
    swsVersion: 1,
    title: product.title,
    brand: product.brand,
    category: product.category,
    collection: product.collection,
    originalPrice: product.originalPrice,
    discountedPrice: product.discountedPrice,
    discountPercent: discount,
    availability: product.availability,
    colors: product.colors,
    specifications: product.specifications,
    images: safeImages,
    imageAlt: product.imageAlt || product.title,
    affiliateUrl: safeAffiliate,
    seoTitle: product.seoTitle || product.title,
    seoDescription: product.seoDescription || product.description.slice(0, 155),
  };

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.seoDescription || product.description.slice(0, 300),
    image: safeImages.length > 0 ? safeImages : undefined,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    category: product.category,
    offers:
      product.discountedPrice > 0
        ? {
            '@type': 'Offer',
            priceCurrency: 'BDT',
            price: String(product.discountedPrice),
            url: safeAffiliate,
            availability:
              product.availability === 'Out of Stock'
                ? 'https://schema.org/OutOfStock'
                : product.availability === 'Limited Stock'
                  ? 'https://schema.org/LimitedAvailability'
                  : 'https://schema.org/InStock',
          }
        : undefined,
  };

  const galleryHtml =
    safeImages.length > 0
      ? `<div class="sws-product-gallery">${safeImages
          .map(
            (img, idx) =>
              `<img src="${escapeHtml(img)}" alt="${escapeHtml(
                idx === 0 ? product.imageAlt || product.title : `${product.title} view ${idx + 1}`
              )}" loading="lazy" />`
          )
          .join('')}</div>`
      : '';

  const specsHtml =
    product.specifications.length > 0
      ? `<ul class="sws-specs">${product.specifications
          .map((spec) => `<li>${escapeHtml(spec)}</li>`)
          .join('')}</ul>`
      : '';

  const colorsHtml =
    product.colors.length > 0
      ? `<p class="sws-colors"><strong>Available Colors:</strong> ${escapeHtml(
          product.colors.join(', ')
        )}</p>`
      : '';

  const priceHtml =
    product.discountedPrice > 0
      ? `<div class="sws-price-box">
          <span class="sws-price-current">${escapeHtml(formatBdt(product.discountedPrice))}</span>
          ${
            product.originalPrice > product.discountedPrice
              ? `<span class="sws-price-original">${escapeHtml(formatBdt(product.originalPrice))}</span>
                 <span class="sws-discount-badge">-${discount}%</span>`
              : ''
          }
        </div>`
      : `<div class="sws-price-box"><span class="sws-price-current">Check current price on Daraz</span></div>`;

  // Escaped JSON-LD script block (prevents </script> injection)
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
  const safeMetaComment = JSON.stringify(structuredMeta).replace(/--/g, '\\u002d\\u002d');

  return `<!-- SWS_PRODUCT:${safeMetaComment} -->
<div class="sws-product-post" data-category="${escapeHtml(product.category)}" data-availability="${escapeHtml(product.availability)}" data-affiliate-url="${escapeHtml(safeAffiliate)}" data-price="${product.discountedPrice}" data-original-price="${product.originalPrice}" data-discount="${discount}">
  ${primaryImage ? `<div class="sws-hero-image"><img src="${escapeHtml(primaryImage)}" alt="${escapeHtml(product.imageAlt || product.title)}" loading="lazy" /></div>` : ''}
  ${galleryHtml}
  ${priceHtml}
  <p class="sws-availability"><strong>Availability:</strong> ${escapeHtml(product.availability)}</p>
  ${product.brand ? `<p class="sws-brand"><strong>Brand:</strong> ${escapeHtml(product.brand)}</p>` : ''}
  ${colorsHtml}
  <div class="sws-description">${escapeHtml(product.description).replace(/\n/g, '<br/>')}</div>
  ${specsHtml}
  ${
    safeAffiliate
      ? `<div class="sws-buy-wrap">
          <a href="${escapeHtml(safeAffiliate)}" target="_blank" rel="sponsored nofollow noopener" class="sws-buy-btn">Buy Now on Daraz Bangladesh</a>
        </div>`
      : ''
  }
  <p class="sws-disclosure">${escapeHtml(affiliateDisclosure)}</p>
</div>
<script type="application/ld+json">${safeJsonLd}</script>`;
}

export async function createBloggerPost(
  accessToken: string,
  blogId: string,
  product: Omit<ProductRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'>,
  affiliateDisclosure: string
): Promise<BloggerPost> {
  const safeBlogId = encodeURIComponent(blogId.trim());
  const labels = Array.from(
    new Set([product.category, product.collection !== 'Standard' ? product.collection : '', ...product.labels].filter(Boolean))
  ).slice(0, 15);

  return bloggerFetch<BloggerPost>(`/blogs/${safeBlogId}/posts`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      kind: 'blogger#post',
      title: product.title,
      content: formatProductAsBloggerHtml(product, affiliateDisclosure),
      labels,
    }),
  });
}

export async function updateBloggerPost(
  accessToken: string,
  blogId: string,
  postId: string,
  product: Omit<ProductRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'discountPercent'>,
  affiliateDisclosure: string
): Promise<BloggerPost> {
  const safeBlogId = encodeURIComponent(blogId.trim());
  const safePostId = encodeURIComponent(postId.trim());
  const labels = Array.from(
    new Set([product.category, product.collection !== 'Standard' ? product.collection : '', ...product.labels].filter(Boolean))
  ).slice(0, 15);

  return bloggerFetch<BloggerPost>(
    `/blogs/${safeBlogId}/posts/${safePostId}`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        kind: 'blogger#post',
        id: postId,
        title: product.title,
        content: formatProductAsBloggerHtml(product, affiliateDisclosure),
        labels,
      }),
    }
  );
}

export async function deleteBloggerPost(
  accessToken: string,
  blogId: string,
  postId: string
): Promise<void> {
  const safeBlogId = encodeURIComponent(blogId.trim());
  const safePostId = encodeURIComponent(postId.trim());
  await bloggerFetch<void>(`/blogs/${safeBlogId}/posts/${safePostId}`, accessToken, {
    method: 'DELETE',
  });
}

export function parseBloggerPostToProductDraft(
  post: BloggerPost
): Partial<ProductRecord> {
  const rawContent = post.content ?? '';
  const match = rawContent.match(/<!--\s*SWS_PRODUCT:(\{[\s\S]*?\})\s*-->/);
  if (match?.[1]) {
    try {
      const parsed = JSON.parse(match[1]) as Record<string, unknown>;
      return {
        title: typeof parsed.title === 'string' ? parsed.title : post.title,
        slug: slugify(post.title),
        brand: typeof parsed.brand === 'string' ? parsed.brand : '',
        category: typeof parsed.category === 'string' ? parsed.category : post.labels?.[0] ?? "Women's Fashion",
        collection:
          typeof parsed.collection === 'string'
            ? (parsed.collection as ProductRecord['collection'])
            : 'Standard',
        originalPrice: Number(parsed.originalPrice) || 0,
        discountedPrice: Number(parsed.discountedPrice) || 0,
        availability:
          typeof parsed.availability === 'string'
            ? (parsed.availability as ProductRecord['availability'])
            : 'Check on Daraz',
        colors: Array.isArray(parsed.colors) ? (parsed.colors as string[]) : [],
        specifications: Array.isArray(parsed.specifications) ? (parsed.specifications as string[]) : [],
        images: Array.isArray(parsed.images) ? (parsed.images as string[]) : [],
        imageAlt: typeof parsed.imageAlt === 'string' ? parsed.imageAlt : post.title,
        affiliateUrl: typeof parsed.affiliateUrl === 'string' ? parsed.affiliateUrl : '',
        seoTitle: typeof parsed.seoTitle === 'string' ? parsed.seoTitle : post.title,
        seoDescription: typeof parsed.seoDescription === 'string' ? parsed.seoDescription : '',
        labels: post.labels ?? [],
        bloggerPostId: post.id,
        bloggerPostUrl: post.url ?? '',
      };
    } catch {
      // Fall through to plain HTML parse
    }
  }

  return {
    title: post.title,
    slug: slugify(post.title),
    description: rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200),
    labels: post.labels ?? [],
    category: post.labels?.[0] ?? "Women's Fashion",
    bloggerPostId: post.id,
    bloggerPostUrl: post.url ?? '',
    availability: 'Check on Daraz',
  };
}
