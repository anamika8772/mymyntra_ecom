import { useEffect, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { Order } from '../types/store';
import { formatCurrencyExact } from '../utils/format';

interface OrderTrackerModalProps {
  open: boolean;
  initialOrderNumber?: string;
  onClose: () => void;
  onLookupOrder: (orderNumber: string) => Promise<Order>;
}

const STAGES: { key: Order['status']; label: string }[] = [
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'DISPATCHED', label: 'Dispatched' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function OrderTrackerModal({
  open,
  initialOrderNumber = '',
  onClose,
  onLookupOrder,
}: OrderTrackerModalProps) {
  const [query, setQuery] = useState(initialOrderNumber || 'ORD-1042');
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const runLookup = async (orderNum: string) => {
    if (!orderNum.trim()) return;
    setIsLoading(true);
    setError('');
    try {
      const result = await onLookupOrder(orderNum);
      setOrder(result);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const target = initialOrderNumber || 'ORD-1042';
    setQuery(target);
    runLookup(target);
  }, [open, initialOrderNumber]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeStageIdx = order ? STAGES.findIndex((s) => s.key === order.status) : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#282C3F]/55 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracker-title"
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#EAEAEC] shadow-2xl my-auto max-h-[92vh] overflow-y-auto rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#EAEAEC] flex items-center justify-between">
          <div>
            <h2 id="tracker-title" className="font-display text-2xl font-bold text-[#282C3F]">
              Track Orders
            </h2>
            <p className="text-xs text-[#696B79]">
              Check delivery progress and payment receipt using your order ID
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracker"
            className="w-10 h-10 flex items-center justify-center border border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F] cursor-pointer rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runLookup(query);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#696B79] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter order ID (e.g. ORD-1042)"
                aria-label="Order reference number"
                className="w-full pl-10 pr-4 py-2.5 min-h-[42px] bg-[#F5F5F6] border border-[#D4D5D9] font-mono text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 min-h-[42px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-sm"
            >
              {isLoading ? 'Searching...' : 'Track'}
            </button>
          </form>

          {error && (
            <div role="alert" className="mt-4 p-4 border border-red-200 bg-red-50 text-xs text-red-700">
              {error}
            </div>
          )}

          {order && (
            <div className="mt-6 space-y-6">
              <div className="p-5 bg-[#F5F5F6] border border-[#EAEAEC]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF3F6C]">
                    {order.order_number} · {order.transaction_id}
                  </span>
                  <span className="font-mono text-xs text-[#696B79]">
                    {new Date(order.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#282C3F]">
                  {order.status_label}
                </h3>
                <p className="mt-1 text-xs text-[#696B79]">{order.estimated_dispatch}</p>

                <div className="mt-5 grid grid-cols-4 gap-2 pt-4 border-t border-[#EAEAEC]">
                  {STAGES.map((stage, idx) => {
                    const completed = idx <= activeStageIdx;
                    return (
                      <div key={stage.key} className="flex flex-col gap-1.5">
                        <div
                          className={`h-1.5 w-full rounded-full ${
                            completed ? 'bg-[#03A685]' : 'bg-[#D4D5D9]'
                          }`}
                        />
                        <div className="flex items-center gap-1 text-xs font-semibold">
                          {completed && <Check className="w-3 h-3 text-[#03A685] shrink-0" aria-hidden="true" />}
                          <span className={completed ? 'text-[#282C3F]' : 'text-[#696B79]'}>
                            {stage.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-[#EAEAEC] divide-y divide-[#EAEAEC] bg-white">
                <div className="px-4 py-3 bg-[#FAFBFC] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#696B79]">
                  <span>Items</span>
                  <span>Amount</span>
                </div>
                {order.items.map((item) => (
                  <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold text-[#282C3F]">{item.product_name}</p>
                      <p className="text-xs text-[#696B79]">
                        {item.variant_name} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-[#282C3F]">
                      {formatCurrencyExact(item.line_total)}
                    </span>
                  </div>
                ))}
                <div className="px-4 py-3 flex items-center justify-between text-sm font-bold text-[#282C3F] bg-[#FAFBFC]">
                  <span>{order.payment_summary || order.payment_method}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyExact(order.total)}
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#696B79]">
                Delivering to: <strong className="text-[#282C3F]">{order.customer_name}</strong>, {order.address}, {order.city} {order.postal_code}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
