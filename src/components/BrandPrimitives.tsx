import { useEffect, useState } from 'react';
import {
  Baby,
  Briefcase,
  Heart,
  Home,
  PawPrint,
  Shirt,
  ShoppingBag,
  Smartphone,
  Tag,
} from 'lucide-react';
import { BRAND_LOGO_PATH, BRAND_NAME } from '../types/store';
import { safeImageUrl } from '../lib/validation';

export function LogoMark({
  src,
  alt = `${BRAND_NAME} logo`,
  sizeClass = 'w-10 h-10',
}: {
  src?: string;
  alt?: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = safeImageUrl(src || BRAND_LOGO_PATH) || BRAND_LOGO_PATH;

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#F4F4F4] border-2 border-[#C6AC66] flex items-center justify-center text-[#222222] font-display font-bold shrink-0`}
        aria-label={alt}
      >
        S
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover border-2 border-[#C6AC66] shrink-0 bg-[#F4F4F4]`}
    />
  );
}

export function CategoryIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case 'shirt':
      return <Shirt className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'paw':
      return <PawPrint className={className} />;
    case 'bag':
      return <ShoppingBag className={className} />;
    default:
      return <Tag className={className} />;
  }
}

export function SafeProductImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  titleFallback,
}: {
  src?: string;
  alt: string;
  className?: string;
  titleFallback?: string;
}) {
  const [failed, setFailed] = useState(false);
  const valid = src ? safeImageUrl(src) : '';

  if (!valid || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#F4F4F4] via-[#FFF3E6] to-[#FFF3E6] flex flex-col items-center justify-center p-4 text-center">
        <ShoppingBag className="w-7 h-7 text-[#E97D15]/70 mb-2" />
        <span className="text-xs font-medium text-[#5C5C5C] line-clamp-2 max-w-[180px]">
          {titleFallback || alt || BRAND_NAME}
        </span>
      </div>
    );
  }

  return (
    <img
      src={valid}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-lg bg-white border border-[#D4D4D4] text-[#222222] text-sm font-medium hover:bg-[#F4F4F4] hover:border-[#B9C5C1] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
    >
      <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      <span>{disabled ? 'Verifying...' : label}</span>
    </button>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#222222]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-xl p-6 shadow-xl">
        <h2
          id="confirm-dialog-title"
          className="font-display text-xl font-bold text-[#222222] mb-2"
        >
          {title}
        </h2>
        <p className="text-sm text-[#5C5C5C] mb-6">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm font-medium text-[#222222] hover:bg-[#F4F4F4] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
