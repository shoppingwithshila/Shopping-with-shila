import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { ProductRecord } from '../types/store';
import { formatBdt, safeHttpsUrl } from '../lib/validation';
import { SafeProductImage } from './BrandPrimitives';

export function ProductDetailModal({
  product,
  affiliateDisclosure,
  onClose,
}: {
  product: ProductRecord | null;
  affiliateDisclosure: string;
  onClose: () => void;
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedColor(product?.colors[0] ?? '');
  }, [product]);

  // Inject dynamic Product JSON-LD strictly without fake ratings or reviews
  useEffect(() => {
    if (!product) return;
    const safeAff = safeHttpsUrl(product.affiliateUrl);
    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      description: product.seoDescription || product.description.slice(0, 280),
      category: product.category,
      image: product.images.length > 0 ? product.images : undefined,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      offers:
        product.discountedPrice > 0
          ? {
              '@type': 'Offer',
              priceCurrency: 'BDT',
              price: String(product.discountedPrice),
              url: safeAff,
              availability:
                product.availability === 'Out of Stock'
                  ? 'https://schema.org/OutOfStock'
                  : product.availability === 'Limited Stock'
                    ? 'https://schema.org/LimitedAvailability'
                    : 'https://schema.org/InStock',
            }
          : undefined,
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'sws-dynamic-product-jsonld';
    script.text = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [product]);

  if (!product) return null;

  const safeAff = safeHttpsUrl(product.affiliateUrl);
  const activeImage = product.images[activeImageIdx] ?? product.images[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#222222]/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-[#E5E5E5] rounded-xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E5E5]">
          <div className="text-xs text-[#5C5C5C] truncate pr-4">
            <span>{product.category}</span>
            {product.brand ? (
              <>
                <span className="mx-1.5" aria-hidden="true">/</span>
                <span>{product.brand}</span>
              </>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C5C5C] hover:bg-[#F4F4F4] hover:text-[#222222] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 items-start max-h-[82vh] overflow-y-auto">
          {/* Gallery */}
          <div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E5E5] bg-[#FFF3E6]">
              <SafeProductImage
                src={activeImage}
                alt={product.imageAlt || product.title}
                titleFallback={product.title}
              />
            </div>
            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2 mt-3">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-square rounded-md overflow-hidden border cursor-pointer transition-colors ${
                      idx === activeImageIdx
                        ? 'border-[#E97D15] ring-1 ring-[#E97D15]'
                        : 'border-[#E5E5E5] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeProductImage
                      src={img}
                      alt={`${product.title} image ${idx + 1}`}
                      titleFallback={String(idx + 1)}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Module */}
          <div className="flex flex-col">
            <h2
              id="pdp-title"
              className="font-display text-2xl font-bold text-[#222222] leading-snug mb-2"
            >
              {product.title}
            </h2>

            <div className="flex items-center gap-2 text-xs text-[#5C5C5C] mb-4">
              <span>{product.availability}</span>
              {product.collection !== 'Standard' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#CF6A09] font-medium">{product.collection}</span>
                </>
              )}
            </div>

            <div className="flex items-baseline gap-3 pb-4 mb-4 border-b border-[#E5E5E5] tabular-nums">
              <span className="text-2xl font-bold text-[#E97D15]">
                {formatBdt(product.discountedPrice)}
              </span>
              {product.originalPrice > product.discountedPrice && product.discountedPrice > 0 && (
                <span className="text-sm text-[#5C5C5C] line-through">
                  {formatBdt(product.originalPrice)}
                </span>
              )}
              {product.discountPercent > 0 && (
                <span className="text-xs font-semibold text-[#E97D15]">
                  Save {product.discountPercent}%
                </span>
              )}
            </div>

            {product.colors.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-medium text-[#5C5C5C] mb-2">
                  Available Colors: <span className="text-[#222222]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        selectedColor === color
                          ? 'bg-[#333333] text-white border-[#333333]'
                          : 'bg-white text-[#222222] border-[#E5E5E5] hover:border-[#C6AC66]'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {safeAff ? (
              <a
                href={safeAff}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] transition-colors mb-4"
              >
                Buy Now on Daraz Bangladesh
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <p className="text-xs text-[#E97D15] mb-4">
                Affiliate link not yet configured for this product.
              </p>
            )}

            {product.description && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#222222] mb-1.5">Description</h3>
                <p className="text-sm text-[#444444] whitespace-pre-line leading-relaxed">
                  {product.description}
                </p>
              </div>
            )}

            {product.specifications.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#222222] mb-1.5">Specifications</h3>
                <ul className="space-y-1 text-sm text-[#444444] list-disc pl-5">
                  {product.specifications.map((spec, i) => (
                    <li key={`${spec}-${i}`}>{spec}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-[#5C5C5C] pt-3 border-t border-[#E5E5E5] leading-relaxed">
              {affiliateDisclosure}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
