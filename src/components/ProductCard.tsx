import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types/store';
import { formatCurrency } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  isAdding?: boolean;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelect,
  onQuickAdd,
  isAdding = false,
}: ProductCardProps) {
  const mrp = Math.round(product.price * 1.2);
  const discountPct = Math.round(((mrp - product.price) / mrp) * 100);

  return (
    <article className="group flex flex-col bg-[#FFFFFF] border border-[#EAEAEC] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(40,44,63,0.08)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F6]">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={`View details for ${product.name}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3F6C]"
        >
          <ResilientImage
            src={product.image_url}
            alt={`${product.name} — ${product.material}`}
            title={product.name}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Functional Wishlist Toggle */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          className="absolute top-2.5 right-2.5 w-10 h-10 flex items-center justify-center rounded-full bg-white/95 border border-[#EAEAEC] text-[#282C3F] shadow-xs hover:border-[#FF3F6C] transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-[#FF3F6C] text-[#FF3F6C]' : 'text-[#282C3F]'
            }`}
            aria-hidden="true"
          />
        </button>

        {/* Myntra-style Quick Add Action Strip */}
        <button
          type="button"
          disabled={!product.in_stock || isAdding}
          onClick={() => onQuickAdd(product)}
          aria-label={`Add ${product.name} to bag`}
          className="absolute inset-x-0 bottom-0 py-2.5 px-4 min-h-[40px] bg-white/96 border-t border-[#EAEAEC] text-[#282C3F] text-xs font-bold uppercase tracking-wider opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 hover:bg-[#FF3F6C] hover:text-white hover:border-[#FF3F6C] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
        >
          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isAdding ? 'Adding...' : 'Add to Bag'}</span>
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wide text-[#282C3F] truncate">
            {product.category_name}
          </span>
          <span className="text-[#696B79] shrink-0">{product.availability_label}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1 text-left text-[15px] font-medium text-[#535766] hover:text-[#282C3F] transition-colors line-clamp-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3F6C]"
        >
          {product.name}
        </button>

        {/* Myntra Price + Strikethrough MRP + Discount Row */}
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-[15px] font-bold text-[#282C3F]">
            {formatCurrency(product.price)}
          </span>
          <span className="text-xs text-[#94969F] line-through">
            {formatCurrency(mrp)}
          </span>
          <span className="text-xs font-semibold text-[#D95B26]">
            ({discountPct}% OFF)
          </span>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#F0F0F2] flex items-center justify-between gap-2 text-xs text-[#696B79]">
          <div className="flex items-center gap-1.5 min-w-0">
            {product.variants.map((variant) => (
              <span
                key={variant.id}
                title={variant.name}
                className="w-3 h-3 rounded-full border border-black/15 inline-block shrink-0"
                style={{ backgroundColor: variant.finish_hex }}
              />
            ))}
            <span className="ml-1 truncate">
              {product.variants.length} {product.variants.length === 1 ? 'option' : 'options'}
            </span>
          </div>
          <span className="whitespace-nowrap shrink-0">{product.origin}</span>
        </div>
      </div>
    </article>
  );
}
