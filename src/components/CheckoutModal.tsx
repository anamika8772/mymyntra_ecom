import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  PackageCheck,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  Cart,
  Order,
  PaymentConfirmPayload,
  PaymentIntentResponse,
  PaymentMethod,
  UserAccount,
} from '../types/store';
import { formatCurrencyExact } from '../utils/format';

interface CheckoutModalProps {
  open: boolean;
  user: UserAccount | null;
  cart: Cart | null;
  onClose: () => void;
  onCreateIntent: (method: PaymentMethod) => Promise<PaymentIntentResponse>;
  onConfirmPayment: (payload: PaymentConfirmPayload) => Promise<Order>;
  onTrackOrder: (orderNumber: string) => void;
}

function detectCardBrand(digits: string): string {
  if (digits.startsWith('4')) return 'Visa';
  if (digits.startsWith('5') || digits.startsWith('2')) return 'Mastercard';
  if (digits.startsWith('3')) return 'Amex';
  return 'Card';
}

export function CheckoutModal({
  open,
  user,
  cart,
  onClose,
  onCreateIntent,
  onConfirmPayment,
  onTrackOrder,
}: CheckoutModalProps) {
  const [step, setStep] = useState<'shipping' | 'gateway' | 'receipt'>('shipping');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD');

  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [upiId, setUpiId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open && user) {
      setCustomerName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
    if (!open) {
      setError('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, user, onClose]);

  if (!open) return null;

  const handleClose = () => {
    setStep('shipping');
    setIntent(null);
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  const handleInitiateGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const created = await onCreateIntent(paymentMethod);
      setIntent(created);
      setStep('gateway');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to payment gateway.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthorizePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    setError('');

    const cleanDigits = cardNumber.replace(/\D/g, '');
    if (paymentMethod === 'CARD') {
      if (cleanDigits.length < 12) {
        setError('Please enter a valid 16-digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Please enter expiry as MM/YY.');
        return;
      }
      if (cardCvc.replace(/\D/g, '').length < 3) {
        setError('Please enter a valid 3 or 4 digit security code.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const order = await onConfirmPayment({
        intent_id: intent.intent_id,
        customer_name: customerName,
        email,
        phone,
        address,
        city,
        postal_code: postalCode,
        payment_method: paymentMethod,
        card_last4: paymentMethod === 'CARD' ? cleanDigits.slice(-4) : undefined,
        card_brand: paymentMethod === 'CARD' ? detectCardBrand(cleanDigits) : undefined,
        upi_id: paymentMethod === 'UPI' ? upiId.trim() : undefined,
      });
      setConfirmedOrder(order);
      setStep('receipt');
      setCardNumber('');
      setCardCvc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment authorization failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCardInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#282C3F]/55 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div
        className="relative w-full max-w-4xl bg-white border border-[#EAEAEC] shadow-2xl my-auto max-h-[92vh] overflow-y-auto rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 sm:px-8 py-5 border-b border-[#EAEAEC] flex items-center justify-between">
          <div>
            <h2 id="checkout-title" className="font-display text-2xl font-bold text-[#282C3F]">
              {step === 'receipt'
                ? 'Order Confirmed'
                : step === 'gateway'
                  ? 'Payment Gateway'
                  : 'Delivery & Payment'}
            </h2>
            <p className="text-xs text-[#696B79]">
              {step === 'receipt' && confirmedOrder
                ? confirmedOrder.status_label
                : step === 'gateway' && intent
                  ? `${intent.gateway} Gateway · Intent ${intent.intent_id}`
                  : 'Step 1 of 2 · Address verification & payment selection'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close checkout"
            className="w-10 h-10 flex items-center justify-center border border-[#D4D5D9] text-[#282C3F] hover:border-[#282C3F] cursor-pointer rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'receipt' && confirmedOrder ? (
          <div className="p-6 sm:p-8">
            <div className="p-6 bg-[#F2FBF8] border border-[#BBE7D9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#03A685] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#03A685]">
                    {confirmedOrder.order_number} · {confirmedOrder.transaction_id}
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#282C3F]">
                    {confirmedOrder.status_label}
                  </h3>
                  <p className="mt-1 text-sm text-[#535766]">{confirmedOrder.estimated_dispatch}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const num = confirmedOrder.order_number;
                  handleClose();
                  onTrackOrder(num);
                }}
                className="px-4 py-2.5 min-h-[40px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-sm"
              >
                Track Order
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#EAEAEC] bg-[#FAFBFC] p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#696B79]">
                  Delivery Address &amp; Payment
                </h4>
                <div className="mt-3 space-y-1 text-sm text-[#282C3F]">
                  <p className="font-bold">{confirmedOrder.customer_name}</p>
                  <p className="text-[#535766]">{confirmedOrder.address}</p>
                  <p className="text-[#535766]">
                    {confirmedOrder.city}, {confirmedOrder.postal_code}
                  </p>
                  <p className="text-[#696B79] font-mono text-xs pt-1">
                    {confirmedOrder.phone} · {confirmedOrder.email}
                  </p>
                  <p className="pt-3 text-xs text-[#03A685] font-bold">
                    {confirmedOrder.payment_summary} ({confirmedOrder.payment_status})
                  </p>
                </div>
              </div>

              <div className="border border-[#EAEAEC] bg-[#FAFBFC] p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#696B79]">
                  Price Summary
                </h4>
                <div className="mt-3 divide-y divide-[#EAEAEC] text-sm">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#282C3F] truncate">
                        {item.quantity} × {item.product_name}
                      </span>
                      <span className="font-mono tabular-nums text-[#282C3F]">
                        {formatCurrencyExact(item.line_total)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-3 flex items-center justify-between font-bold text-[#282C3F]">
                    <span>Total {confirmedOrder.payment_status === 'PAID' ? 'Paid' : 'Due on Delivery'}</span>
                    <span className="font-mono text-base tabular-nums text-[#282C3F]">
                      {formatCurrencyExact(confirmedOrder.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : step === 'gateway' && intent ? (
          <form onSubmit={handleAuthorizePayment} className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5 border-b lg:border-b-0 lg:border-r border-[#EAEAEC]">
              <button
                type="button"
                onClick={() => {
                  setStep('shipping');
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#696B79] hover:text-[#282C3F] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Delivery Address</span>
              </button>

              <div className="p-4 bg-[#F5F5F6] border border-[#EAEAEC] flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-xs font-bold text-[#282C3F]">
                    {intent.gateway} GATEWAY · {intent.mode.toUpperCase()}
                  </div>
                  <p className="mt-1 text-xs text-[#696B79]">{intent.publishable_note}</p>
                </div>
                <Lock className="w-4 h-4 text-[#03A685] shrink-0" aria-hidden="true" />
              </div>

              {paymentMethod === 'CARD' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="gw-card" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                      Card Number
                    </label>
                    <input
                      id="gw-card"
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-[#D4D5D9] font-mono text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="gw-exp" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                        Valid Thru (MM/YY)
                      </label>
                      <input
                        id="gw-exp"
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        placeholder="08/29"
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-[#D4D5D9] font-mono text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="gw-cvc" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                        CVV
                      </label>
                      <input
                        id="gw-cvc"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="424"
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-[#D4D5D9] font-mono text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'UPI' && (
                <div>
                  <label htmlFor="gw-upi" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Enter UPI ID
                  </label>
                  <input
                    id="gw-upi"
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="name@okaxis"
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-[#D4D5D9] font-mono text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>
              )}

              {paymentMethod === 'COD' && (
                <div className="p-4 bg-[#F5F5F6] border border-[#EAEAEC] text-sm text-[#535766] space-y-2">
                  <p className="font-bold text-[#282C3F]">Cash on Delivery Confirmation</p>
                  <p className="text-xs leading-relaxed">
                    Pay <span className="font-mono font-bold text-[#282C3F]">{formatCurrencyExact(intent.amount)}</span> via cash or UPI upon delivery at {address}, {city}.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAFBFC] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#696B79]">
                  Payment Summary
                </h3>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#535766]">
                    <span>Deliver to</span>
                    <span className="text-[#282C3F] font-semibold">{customerName}</span>
                  </div>
                  <div className="flex justify-between text-[#535766]">
                    <span>Payment Mode</span>
                    <span className="text-[#282C3F] font-mono font-semibold">{paymentMethod}</span>
                  </div>
                  <div className="pt-3 border-t border-[#EAEAEC] flex justify-between font-bold text-[#282C3F]">
                    <span>Payable Amount</span>
                    <span className="font-mono text-xl tabular-nums">
                      {formatCurrencyExact(intent.amount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                {error && (
                  <p role="alert" className="mb-3 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 min-h-[48px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 rounded-sm"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isSubmitting
                      ? 'Authorizing...'
                      : paymentMethod === 'COD'
                        ? `Confirm COD Order — ${formatCurrencyExact(intent.amount)}`
                        : `Pay Now — ${formatCurrencyExact(intent.amount)}`}
                  </span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleInitiateGateway} className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5 border-b lg:border-b-0 lg:border-r border-[#EAEAEC]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#696B79]">
                01. Delivery Contact &amp; Address
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="chk-name" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Aria Lindholm"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-email" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@studio.com"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+45 20 14 88 00"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="chk-address" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Address (House No, Building, Street)
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Bredgade 45, 3. th"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-city" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    City
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Copenhagen"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-postal" className="block text-xs font-bold text-[#282C3F] mb-1.5">
                    Pin / Postal Code
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="1260"
                    className="w-full px-3.5 py-2.5 min-h-[42px] bg-white border border-[#D4D5D9] text-sm text-[#282C3F] font-mono focus:outline-none focus:border-[#282C3F] rounded-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#EAEAEC]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#696B79] mb-3">
                  02. Choose Payment Mode
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`flex items-center gap-3 p-3.5 border text-left transition-colors cursor-pointer rounded-sm ${
                      paymentMethod === 'CARD'
                        ? 'border-[#FF3F6C] bg-[#FFF5F7]'
                        : 'border-[#D4D5D9] bg-white hover:border-[#282C3F]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#FF3F6C] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-bold text-[#282C3F]">Card Gateway</div>
                      <div className="text-[11px] text-[#696B79]">Credit / Debit</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`flex items-center gap-3 p-3.5 border text-left transition-colors cursor-pointer rounded-sm ${
                      paymentMethod === 'UPI'
                        ? 'border-[#FF3F6C] bg-[#FFF5F7]'
                        : 'border-[#D4D5D9] bg-white hover:border-[#282C3F]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-[#FF3F6C] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-bold text-[#282C3F]">UPI Pay</div>
                      <div className="text-[11px] text-[#696B79]">Instant VPA</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`flex items-center gap-3 p-3.5 border text-left transition-colors cursor-pointer rounded-sm ${
                      paymentMethod === 'COD'
                        ? 'border-[#FF3F6C] bg-[#FFF5F7]'
                        : 'border-[#D4D5D9] bg-white hover:border-[#282C3F]'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4 text-[#FF3F6C] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-bold text-[#282C3F]">Cash on Delivery</div>
                      <div className="text-[11px] text-[#696B79]">Pay on arrival</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAFBFC] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#696B79]">
                  Price Details
                </h3>

                <div className="mt-4 divide-y divide-[#EAEAEC]">
                  {(cart?.items ?? []).map((item) => (
                    <div key={item.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-[#282C3F]">{item.product_name}</p>
                        <p className="text-xs text-[#696B79]">
                          {item.variant_name} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-[#282C3F] shrink-0">
                        {formatCurrencyExact(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-[#EAEAEC] space-y-2 text-sm">
                  <div className="flex justify-between text-[#535766]">
                    <span>Total MRP / Subtotal</span>
                    <span className="font-mono tabular-nums text-[#282C3F]">
                      {formatCurrencyExact(cart?.subtotal ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#535766]">
                    <span>Shipping Fee</span>
                    <span className="font-mono tabular-nums font-semibold text-[#03A685]">
                      {cart?.shipping_fee === 0 ? 'FREE' : formatCurrencyExact(cart?.shipping_fee ?? 0)}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-[#EAEAEC] flex justify-between font-bold text-[#282C3F]">
                    <span>Total Amount</span>
                    <span className="font-mono text-lg tabular-nums">
                      {formatCurrencyExact(cart?.total ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                {error && (
                  <p role="alert" className="mb-3 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting || (cart?.items.length ?? 0) === 0}
                  className="w-full py-3.5 px-6 min-h-[48px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors disabled:opacity-50 cursor-pointer rounded-sm"
                >
                  {isSubmitting ? 'Connecting to Gateway...' : 'Continue to Payment'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
