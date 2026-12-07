import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Heart, Search, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Header } from './components/Header';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ResilientImage } from './components/ResilientImage';
import {
  addCartItem,
  confirmPaymentAndOrder,
  createPaymentIntent,
  deleteCartItem,
  fetchCart,
  fetchCategories,
  fetchProducts,
  loginAccount,
  lookupOrder,
  registerAccount,
  setAuthToken,
  updateCartItemQty,
} from './lib/api';
import type {
  Cart,
  Category,
  PaymentConfirmPayload,
  Product,
  UserAccount,
} from './types/store';

const HERO_IMAGE_URL = '/src/assets/images/hero_stylish_atelier_1796635124581.jpg';

const DEPARTMENT_SPOTLIGHTS = [
  { index: '01', slug: 'dresses', title: 'Tailored Dresses', detail: 'Silk & wool silhouettes · 17% Off' },
  { index: '02', slug: 'electronics', title: 'Smart Electronics', detail: 'Titanium ANC audio & wearables' },
  { index: '03', slug: 'living', title: 'Modern Living', detail: 'European oak seating & brass' },
  { index: '04', slug: 'objects', title: 'Studio Objects', detail: 'Honed travertine & desk clocks' },
];

interface PendingBagAction {
  productId: number;
  variantId: number;
  quantity: number;
  productName: string;
}

export default function App() {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [wishlistOnly, setWishlistOnly] = useState<boolean>(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ordering, setOrdering] = useState<string>('featured');

  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string>('');
  const [quickAddingId, setQuickAddingId] = useState<number | null>(null);
  const [busyCartItemId, setBusyCartItemId] = useState<number | null>(null);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authContextMsg, setAuthContextMsg] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<PendingBagAction | null>(null);

  const [isBagOpen, setIsBagOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState<boolean>(false);
  const [trackerOrderNumber, setTrackerOrderNumber] = useState<string>('ORD-1042');
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {
        /* Categories retry gracefully */
      });
  }, []);

  const loadProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    setCatalogError('');
    try {
      const data = await fetchProducts({
        category: selectedCategory,
        search: searchQuery,
        ordering,
      });
      setProducts(data);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setIsLoadingProducts(false);
    }
  }, [selectedCategory, searchQuery, ordering]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  const toggleWishlist = (productId: number) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Removed from Wishlist');
        return prev.filter((id) => id !== productId);
      }
      showToast('Saved to Wishlist');
      return [...prev, productId];
    });
  };

  const handleAuthSuccess = async (authUser: UserAccount, token: string) => {
    setAuthToken(token);
    setUser(authUser);
    setIsAuthOpen(false);
    setAuthContextMsg('');

    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      const updated = await addCartItem(action.productId, action.variantId, action.quantity);
      setCart(updated);
      showToast(`Signed in · Added ${action.productName} to bag`);
      setActiveProduct(null);
      setIsBagOpen(true);
    } else {
      const existingCart = await fetchCart();
      setCart(existingCart);
      showToast(`Welcome back, ${authUser.name.split(' ')[0]}`);
    }
  };

  const handleLogin = async (payload: { email: string; password: string }) => {
    const res = await loginAccount(payload);
    await handleAuthSuccess(res.user, res.token);
    return res;
  };

  const handleRegister = async (payload: { name: string; email: string; password: string }) => {
    const res = await registerAccount(payload);
    await handleAuthSuccess(res.user, res.token);
    return res;
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setCart(null);
    setPendingAction(null);
    showToast('Logged out of your account');
  };

  const handleOpenBag = () => {
    if (!user) {
      setAuthContextMsg('Login or Signup to view your shopping bag.');
      setIsAuthOpen(true);
      return;
    }
    setIsBagOpen(true);
  };

  const handleQuickAdd = async (product: Product) => {
    const defaultVariant = product.variants[0];
    if (!defaultVariant) return;

    if (!user) {
      setPendingAction({
        productId: product.id,
        variantId: defaultVariant.id,
        quantity: 1,
        productName: product.name,
      });
      setAuthContextMsg(`Login or Signup to add "${product.name}" to your bag.`);
      setIsAuthOpen(true);
      return;
    }

    setQuickAddingId(product.id);
    try {
      const updated = await addCartItem(product.id, defaultVariant.id, 1);
      setCart(updated);
      showToast(`Added ${product.name} to bag`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item.');
    } finally {
      setQuickAddingId(null);
    }
  };

  const handleAddFromModal = async (productId: number, variantId: number, quantity: number) => {
    const targetProduct = products.find((p) => p.id === productId) ?? activeProduct;
    if (!user) {
      setPendingAction({
        productId,
        variantId,
        quantity,
        productName: targetProduct?.name || 'selected item',
      });
      setAuthContextMsg('Login or Signup before adding items to your bag.');
      setIsAuthOpen(true);
      return;
    }

    const updated = await addCartItem(productId, variantId, quantity);
    setCart(updated);
    showToast('Added item to shopping bag');
  };

  const handleUpdateQty = async (itemId: number, quantity: number) => {
    setBusyCartItemId(itemId);
    try {
      const updated = await updateCartItemQty(itemId, quantity);
      setCart(updated);
    } finally {
      setBusyCartItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    setBusyCartItemId(itemId);
    try {
      const updated = await deleteCartItem(itemId);
      setCart(updated);
    } finally {
      setBusyCartItemId(null);
    }
  };

  const handleConfirmPayment = async (payload: PaymentConfirmPayload) => {
    const order = await confirmPaymentAndOrder(payload);
    const refreshedCart = await fetchCart();
    setCart(refreshedCart);
    loadProducts();
    return order;
  };

  const visibleProducts = wishlistOnly
    ? products.filter((p) => wishlistIds.includes(p.id))
    : products;

  const totalCatalogCount = categories.reduce((sum, cat) => sum + cat.product_count, 0) || products.length;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#282C3F]">
      {/* Slim Dismissible Announcement Bar (<= 36px, non-sticky) */}
      {!bannerDismissed && (
        <div className="bg-[#282C3F] text-white text-xs h-9 px-4 flex items-center justify-center relative">
          <p className="truncate pr-8 tracking-wide font-medium">
            Season Edit · Flat 17% Off Dresses, Smart Electronics &amp; Living · Free Shipping Over $450
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/75 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Header
        bagCount={cart?.item_count ?? 0}
        activeCategory={selectedCategory}
        user={user}
        onSelectCategory={(slug) => {
          setWishlistOnly(false);
          setSelectedCategory(slug);
        }}
        onOpenBag={handleOpenBag}
        onOpenTracker={() => {
          setTrackerOrderNumber('ORD-1042');
          setIsTrackerOpen(true);
        }}
        onOpenAuth={() => {
          setAuthContextMsg('');
          setIsAuthOpen(true);
        }}
      />

      <main className="flex-1">
        {/* Section 1: Myntra-Style Editorial Split Hero */}
        <section className="bg-[#F5F5F6] border-b border-[#EAEAEC]">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch bg-white border border-[#EAEAEC] shadow-[0_4px_20px_rgba(40,44,63,0.05)]">
              <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF3F6C]">
                    New Season Edit · Dresses &amp; Tech
                  </p>
                  <h1
                    className="mt-4 font-display font-bold text-[#282C3F] leading-[1.06] tracking-tight"
                    style={{
                      fontSize: 'clamp(2.25rem, 3.9vw, 3.5rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Runway tailoring, titanium audio &amp; modern living.
                  </h1>
                  <p className="mt-4 text-sm sm:text-base text-[#535766] leading-relaxed max-w-[42ch]">
                    Discover draped mulberry silk dresses, adaptive noise-canceling headphones, and architectural home pieces with instant gateway checkout.
                  </p>
                </div>

                <div className="mt-8 pt-4 flex flex-wrap items-center gap-4">
                  <a
                    href="#collection"
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 min-h-[46px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider rounded-sm hover:bg-[#E72756] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  {!user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthContextMsg('Login or Signup to unlock your shopping bag & wishlist.');
                        setIsAuthOpen(true);
                      }}
                      className="px-5 py-3.5 min-h-[46px] border border-[#D4D5D9] text-xs font-bold uppercase tracking-wider text-[#282C3F] hover:border-[#282C3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-sm"
                    >
                      Login / Signup
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTrackerOrderNumber('ORD-1042');
                        setIsTrackerOpen(true);
                      }}
                      className="px-5 py-3.5 min-h-[46px] border border-[#D4D5D9] text-xs font-bold uppercase tracking-wider text-[#282C3F] hover:border-[#282C3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-sm"
                    >
                      Track Order
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] lg:min-h-[440px] w-full overflow-hidden bg-[#131518]">
                  <ResilientImage
                    src={HERO_IMAGE_URL}
                    alt="Draped silk dress beside brushed titanium headphones and aluminum wireless speaker"
                    title="Atelier Nord Flagship Collection"
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-Column Quick Department Strip */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {DEPARTMENT_SPOTLIGHTS.map((dept) => (
                <button
                  key={dept.slug}
                  type="button"
                  onClick={() => {
                    setWishlistOnly(false);
                    setSelectedCategory(dept.slug);
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left p-4 bg-white border border-[#EAEAEC] hover:border-[#FF3F6C] transition-colors flex items-baseline gap-3 cursor-pointer"
                >
                  <span className="font-mono text-xs font-bold text-[#FF3F6C] tabular-nums shrink-0">
                    {dept.index}.
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#282C3F]">{dept.title}</h2>
                    <p className="mt-0.5 text-xs text-[#696B79]">{dept.detail}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Myntra-Style Catalog & Filter Grid */}
        <section id="collection" className="py-14 lg:py-16 border-b border-[#EAEAEC] bg-white">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF3F6C]">
                  Trending Styles &amp; Gear
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#282C3F]">
                  Shop All Categories
                </h2>
              </div>
              <p className="text-sm text-[#696B79] tabular-nums">
                Showing {visibleProducts.length} of {totalCatalogCount} products
              </p>
            </div>

            {/* Filter, Wishlist & Search Bar */}
            <div className="mt-6 pb-6 border-b border-[#EAEAEC] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Filter collection by category"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!wishlistOnly && selectedCategory === 'all'}
                  onClick={() => {
                    setWishlistOnly(false);
                    setSelectedCategory('all');
                  }}
                  className={`px-4 py-2 min-h-[40px] text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border rounded-sm ${
                    !wishlistOnly && selectedCategory === 'all'
                      ? 'bg-[#282C3F] text-white border-[#282C3F]'
                      : 'bg-white text-[#535766] border-[#D4D5D9] hover:border-[#282C3F]'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={!wishlistOnly && selectedCategory === cat.slug}
                    onClick={() => {
                      setWishlistOnly(false);
                      setSelectedCategory(cat.slug);
                    }}
                    className={`px-4 py-2 min-h-[40px] text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border rounded-sm ${
                      !wishlistOnly && selectedCategory === cat.slug
                        ? 'bg-[#282C3F] text-white border-[#282C3F]'
                        : 'bg-white text-[#535766] border-[#D4D5D9] hover:border-[#282C3F]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setWishlistOnly((v) => !v)}
                  aria-pressed={wishlistOnly}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border rounded-sm ${
                    wishlistOnly
                      ? 'bg-[#FF3F6C] text-white border-[#FF3F6C]'
                      : 'bg-white text-[#282C3F] border-[#D4D5D9] hover:border-[#FF3F6C]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-white' : 'text-[#FF3F6C]'}`}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">Wishlist ({wishlistIds.length})</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1 sm:w-72">
                  <Search
                    className="w-4 h-4 text-[#696B79] absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for dresses, headphones, watches..."
                    aria-label="Search for products"
                    className="w-full pl-10 pr-3 py-2 min-h-[40px] bg-[#F5F5F6] border border-[#EAEAEC] text-xs text-[#282C3F] placeholder:text-[#696B79] focus:outline-none focus:bg-white focus:border-[#282C3F] rounded-sm"
                  />
                </div>

                <label className="sr-only" htmlFor="sort-select">
                  Sort products
                </label>
                <select
                  id="sort-select"
                  value={ordering}
                  onChange={(e) => setOrdering(e.target.value)}
                  className="px-3.5 py-2 min-h-[40px] bg-white border border-[#D4D5D9] text-xs font-semibold text-[#282C3F] focus:outline-none focus:border-[#282C3F] cursor-pointer rounded-sm"
                >
                  <option value="featured">Sort by: Recommended</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                </select>
              </div>
            </div>

            {catalogError ? (
              <div className="py-16 text-center border border-[#EAEAEC] bg-[#F5F5F6] mt-8">
                <p className="text-sm text-[#282C3F] font-semibold">{catalogError}</p>
                <button
                  type="button"
                  onClick={loadProducts}
                  className="mt-4 px-5 py-2.5 min-h-[40px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider cursor-pointer rounded-sm"
                >
                  Retry
                </button>
              </div>
            ) : isLoadingProducts ? (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="animate-pulse border border-[#EAEAEC] p-4">
                    <div className="aspect-[4/3] bg-[#F5F5F6]" />
                    <div className="mt-4 h-3 w-24 bg-[#EAEAEC]" />
                    <div className="mt-2 h-5 w-48 bg-[#EAEAEC]" />
                    <div className="mt-2 h-4 w-32 bg-[#EAEAEC]" />
                  </div>
                ))}
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="py-16 text-center mt-8 border border-[#EAEAEC] bg-[#F5F5F6]">
                <p className="font-display text-2xl font-bold text-[#282C3F]">
                  {wishlistOnly ? 'Your wishlist is empty' : 'No matching styles found'}
                </p>
                <p className="mt-2 text-sm text-[#696B79]">
                  {wishlistOnly
                    ? 'Tap the heart icon on any dress, gadget, or home object to save it here.'
                    : 'Clear your filters or search query to explore all products.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWishlistOnly(false);
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-5 px-5 py-2.5 min-h-[40px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#E72756] transition-colors cursor-pointer rounded-sm"
                >
                  View All Products
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onSelect={setActiveProduct}
                    onQuickAdd={handleQuickAdd}
                    isAdding={quickAddingId === product.id}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Myntra-Style Customer Promises */}
        <section className="py-14 lg:py-16 bg-[#FAFBFC]">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-white border border-[#EAEAEC]">
                <div className="font-mono text-xl font-bold text-[#FF3F6C] tabular-nums">100%</div>
                <h3 className="mt-2 text-sm font-bold uppercase tracking-wide text-[#282C3F]">
                  Original Guarantee
                </h3>
                <p className="mt-1.5 text-xs text-[#696B79] leading-relaxed">
                  Authenticated Como silk dresses, Denmark-engineered titanium audio, and certified studio furniture.
                </p>
              </div>

              <div className="p-6 bg-white border border-[#EAEAEC]">
                <div className="font-mono text-xl font-bold text-[#FF3F6C] tabular-nums">30 Days</div>
                <h3 className="mt-2 text-sm font-bold uppercase tracking-wide text-[#282C3F]">
                  Easy Returns &amp; Exchange
                </h3>
                <p className="mt-1.5 text-xs text-[#696B79] leading-relaxed">
                  Complimentary pickup for size exchanges on dresses or unopened electronics within 30 days.
                </p>
              </div>

              <div className="p-6 bg-white border border-[#EAEAEC]">
                <div className="font-mono text-xl font-bold text-[#FF3F6C] tabular-nums">256-bit</div>
                <h3 className="mt-2 text-sm font-bold uppercase tracking-wide text-[#282C3F]">
                  Encrypted Gateway Checkout
                </h3>
                <p className="mt-1.5 text-xs text-[#696B79] leading-relaxed">
                  Member-authenticated bags with Stripe Card gateway, UPI Instant, and Cash on Delivery.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Section 4: Clean Retail Footer */}
      <footer className="border-t border-[#EAEAEC] bg-[#FFFFFF]">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="font-display text-xl font-bold text-[#282C3F]">
              Atelier Nord
            </span>
            <p className="mt-1 text-xs text-[#696B79]">
              Online Shopping for Dresses, Electronics &amp; Modern Living
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-bold uppercase tracking-wider text-[#535766]">
            <a href="#collection" className="hover:text-[#FF3F6C] transition-colors">
              Shop
            </a>
            <button
              type="button"
              onClick={() => {
                setAuthContextMsg('');
                setIsAuthOpen(true);
              }}
              className="hover:text-[#FF3F6C] transition-colors cursor-pointer"
            >
              {user ? 'Profile' : 'Login / Signup'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTrackerOrderNumber('ORD-1042');
                setIsTrackerOpen(true);
              }}
              className="hover:text-[#FF3F6C] transition-colors cursor-pointer"
            >
              Track Orders
            </button>
            <button
              type="button"
              onClick={handleOpenBag}
              className="hover:text-[#FF3F6C] transition-colors cursor-pointer"
            >
              Bag
            </button>
          </div>

          <p className="text-xs text-[#696B79]">
            © 2026 Atelier Nord. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Non-intrusive Add-to-Bag / Wishlist Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-[#282C3F] text-white text-xs font-semibold shadow-xl rounded-sm"
        >
          <Check className="w-3.5 h-3.5 text-[#03A685]" aria-hidden="true" />
          <span>{toastMessage}</span>
          {user && (
            <button
              type="button"
              onClick={() => {
                setToastMessage('');
                setIsBagOpen(true);
              }}
              className="ml-2 underline underline-offset-2 text-[#FF3F6C] hover:text-white cursor-pointer"
            >
              VIEW BAG
            </button>
          )}
        </div>
      )}

      {/* Interactive Modals & Drawers */}
      <AuthModal
        open={isAuthOpen}
        user={user}
        contextMessage={authContextMsg}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingAction(null);
        }}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onLogout={handleLogout}
      />

      <ProductDetailModal
        product={activeProduct}
        isWishlisted={activeProduct ? wishlistIds.includes(activeProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        onClose={() => setActiveProduct(null)}
        onAddToBag={handleAddFromModal}
      />

      <CartDrawer
        open={isBagOpen}
        cart={cart}
        busyItemId={busyCartItemId}
        onClose={() => setIsBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setIsBagOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={isCheckoutOpen}
        user={user}
        cart={cart}
        onClose={() => setIsCheckoutOpen(false)}
        onCreateIntent={createPaymentIntent}
        onConfirmPayment={handleConfirmPayment}
        onTrackOrder={(orderNum) => {
          setTrackerOrderNumber(orderNum);
          setIsTrackerOpen(true);
        }}
      />

      <OrderTrackerModal
        open={isTrackerOpen}
        initialOrderNumber={trackerOrderNumber}
        onClose={() => setIsTrackerOpen(false)}
        onLookupOrder={lookupOrder}
      />
    </div>
  );
}
