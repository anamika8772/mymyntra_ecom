import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import type { Cart } from '../types/store';
import { formatCurrencyExact } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  open: boolean;
  cart: Cart | null;
  busyItemId: number | null;
  onClose: () => void;
  onUpdateQty: (itemId: number, quantity: number) => Promise<void>;
  onRemoveItem: (itemId: number) => Promise<void>;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  busyItemId,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const threshold = cart?.free_shipping_threshold ?? 450;
  const remainingForFreeShipping = Math.max(0, threshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#282C3F]/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <aside
        className="w-full max-w-md bg-white h-full border-l border-[#EAEAEC] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#EAEAEC] flex items-center justify-between">
          <div>
            <h2 id="cart-drawer-title" className="font-display text-xl font-bold uppercase tracking-wide text-[#282C3F]">
              Shopping Bag
            </h2>
            <p className="text-xs text-[#696B79] tabular-nums">
              {cart?.item_count ?? 0} {cart?.item_count === 1 ? 'item' : 'items'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center border border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F] transition-colors cursor-pointer rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        <div className="px-6 py-3.5 bg-[#F5F5F6] border-b border-[#EAEAEC]">
          <div className="flex items-center justify-between text-xs text-[#282C3F] font-medium">
            <span>
              {remainingForFreeShipping === 0 && items.length > 0
                ? 'Yay! Free express shipping unlocked'
                : `Add ${formatCurrencyExact(remainingForFreeShipping)} more for free shipping`}
            </span>
            <span className="font-mono tabular-nums text-[#03A685] font-bold">{progressPct}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#EAEAEC] overflow-hidden rounded-full">
            <div
              className="h-full bg-[#03A685] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 divide-y divide-[#EAEAEC]">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-xl font-bold text-[#282C3F]">Hey, it feels so light!</p>
              <p className="mt-2 text-sm text-[#696B79] max-w-xs mx-auto">
                There is nothing in your bag. Let&apos;s add dresses, electronics, or living pieces.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 min-h-[40px] border border-[#FF3F6C] text-xs font-bold uppercase tracking-wider text-[#FF3F6C] hover:bg-[#FF3F6C] hover:text-white transition-colors cursor-pointer rounded-sm"
              >
                Add Items from Store
              </button>
            </div>
          ) : (
            items.map((item) => {
              const isBusy = busyItemId === item.id;
              return (
                <div key={item.id} className="py-5 flex gap-4">
                  <div className="w-24 aspect-[4/3] bg-[#F5F5F6] border border-[#EAEAEC] shrink-0 overflow-hidden">
                    <ResilientImage
                      src={item.image_url}
                      alt={item.product_name}
                      title={item.product_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#282C3F] truncate">
                          {item.product_name}
                        </h3>
                        <p className="text-xs text-[#696B79] truncate mt-0.5">{item.variant_name}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.product_name}`}
                        className="p-1.5 text-[#696B79] hover:text-[#FF3F6C] disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D4D5D9] bg-white rounded-sm">
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Decrease quantity of ${item.product_name}`}
                          onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-[#282C3F] hover:bg-[#F5F5F6] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums text-[#282C3F]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Increase quantity of ${item.product_name}`}
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center text-[#282C3F] hover:bg-[#F5F5F6] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-bold text-[#282C3F] tabular-nums">
                        {formatCurrencyExact(item.line_total)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && cart && (
          <div className="p-6 border-t border-[#EAEAEC] bg-[#FAFBFC]">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#535766]">
                <span>Price Details ({cart.item_count} items)</span>
                <span className="font-mono tabular-nums text-[#282C3F]">
                  {formatCurrencyExact(cart.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#535766]">
                <span>Shipping Fee</span>
                <span className="font-mono tabular-nums font-semibold text-[#03A685]">
                  {cart.shipping_fee === 0 ? 'FREE' : formatCurrencyExact(cart.shipping_fee)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#EAEAEC] flex items-center justify-between font-bold text-[#282C3F]">
                <span>Total Amount</span>
                <span className="font-mono text-lg tabular-nums">
                  {formatCurrencyExact(cart.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-5 w-full py-3.5 px-6 min-h-[48px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors flex items-center justify-center gap-2 cursor-pointer rounded-sm"
            >
              <span>Place Order</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
