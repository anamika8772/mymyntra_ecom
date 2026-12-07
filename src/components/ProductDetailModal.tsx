import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types/store';
import { formatCurrencyExact } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onClose: () => void;
  onAddToBag: (productId: number, variantId: number, quantity: number) => Promise<void>;
}

export function ProductDetailModal({
  product,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onAddToBag,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (product && product.variants.length > 0) {
      setSelectedVariantId(product.variants[0].id);
      setQuantity(1);
      setJustAdded(false);
      setErrorMessage('');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const unitPrice = Math.max(0, product.price + (activeVariant?.price_delta ?? 0));
  const mrp = Math.round(unitPrice * 1.2);
  const maxStock = activeVariant ? activeVariant.stock_quantity : 0;

  const handleAdd = async () => {
    if (!activeVariant || maxStock < 1) return;
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await onAddToBag(product.id, activeVariant.id, quantity);
      setJustAdded(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to add item to bag.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#282C3F]/55 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative w-full max-w-5xl bg-white border border-[#EAEAEC] shadow-2xl my-auto max-h-[92vh] overflow-y-auto rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product detail"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center bg-white border border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F] transition-colors cursor-pointer rounded-full"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left: Product Imagery & Specifications */}
          <div className="lg:col-span-7 bg-[#F5F5F6] p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EAEAEC]">
            <div className="aspect-[4/3] w-full overflow-hidden border border-[#EAEAEC] bg-white">
              <ResilientImage
                src={product.image_url}
                alt={product.name}
                title={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 pt-6 border-t border-[#EAEAEC] text-sm">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#696B79]">Material</div>
                <div className="mt-1 font-medium text-[#282C3F]">{product.material}</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#696B79]">Specifications</div>
                <div className="mt-1 font-mono text-xs text-[#282C3F] tabular-nums">
                  {product.dimensions}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#696B79]">Origin</div>
                <div className="mt-1 font-medium text-[#282C3F]">{product.origin}</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#696B79]">Dispatch</div>
                <div className="mt-1 font-medium text-[#282C3F]">{product.lead_time}</div>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#696B79]">
                <span className="font-bold uppercase tracking-wider text-[#282C3F]">
                  Atelier Nord · {product.category_name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeVariant?.sku || product.sku}</span>
              </div>

              <h2
                id="pdp-title"
                className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#282C3F] leading-tight"
              >
                {product.name}
              </h2>

              <div className="mt-3 flex items-baseline gap-2.5 font-mono tabular-nums">
                <span className="text-2xl font-bold text-[#282C3F]">
                  {formatCurrencyExact(unitPrice)}
                </span>
                <span className="text-sm text-[#94969F] line-through">
                  MRP {formatCurrencyExact(mrp)}
                </span>
                <span className="text-sm font-bold text-[#D95B26]">(17% OFF)</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#03A685]">inclusive of all taxes</p>

              <p className="mt-4 text-sm text-[#535766] leading-relaxed">
                {product.description}
              </p>

              {/* Select Size / Finish */}
              <div className="mt-6 pt-5 border-t border-[#EAEAEC]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#282C3F]">
                    Select Size / Edition
                  </span>
                  <span className="text-[#696B79] font-medium">{activeVariant?.name}</span>
                </div>

                <div className="mt-3 space-y-2">
                  {product.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                          setJustAdded(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] text-left text-sm border rounded-sm transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#FF3F6C] bg-[#FFF5F7] text-[#282C3F]'
                            : 'border-[#D4D5D9] bg-white text-[#535766] hover:border-[#282C3F]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: variant.finish_hex }}
                          />
                          <span className="truncate font-semibold text-[#282C3F]">
                            {variant.name}
                          </span>
                        </span>
                        <span className="font-mono text-xs tabular-nums shrink-0 ml-2">
                          {variant.price_delta === 0
                            ? 'Standard'
                            : variant.price_delta > 0
                              ? `+${formatCurrencyExact(variant.price_delta)}`
                              : formatCurrencyExact(variant.price_delta)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Stock */}
              <div className="mt-5 flex items-center justify-between gap-4">
                <div className="inline-flex items-center border border-[#D4D5D9] bg-white rounded-sm">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center text-[#282C3F] hover:bg-[#F5F5F6] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums text-[#282C3F]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxStock}
                    onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    className="w-10 h-10 flex items-center justify-center text-[#282C3F] hover:bg-[#F5F5F6] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#03A685]">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {maxStock > 0 ? `${maxStock} in stock` : 'Out of Stock'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#EAEAEC]">
              {errorMessage && (
                <p role="alert" className="mb-3 text-xs text-red-700 font-medium">
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={isSubmitting || maxStock < 1}
                  onClick={handleAdd}
                  className="flex-1 py-3.5 px-6 min-h-[48px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider rounded-sm hover:bg-[#E72756] transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isSubmitting ? 'Adding...' : `Add to Bag — ${formatCurrencyExact(unitPrice * quantity)}`}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className={`px-5 py-3.5 min-h-[48px] border text-xs font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                    isWishlisted
                      ? 'border-[#FF3F6C] text-[#FF3F6C] bg-[#FFF5F7]'
                      : 'border-[#D4D5D9] text-[#282C3F] bg-white hover:border-[#282C3F]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isWishlisted ? 'fill-[#FF3F6C] text-[#FF3F6C]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isWishlisted ? 'Wishlisted' : 'Wishlist'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
