import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Disc,
  FileAudio,
  Heart,
  Lock,
  MapPin,
  Radio,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { Order, ReleaseFormat } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FormatBadge: React.FC<{ format: ReleaseFormat }> = ({ format }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#141414] border border-[#2C2C2C] text-[10px] font-mono uppercase text-[#D0CBC3]">
    {format === 'vinyl' && <Disc className="w-3 h-3 text-[#F28C45]" />}
    {format === 'cassette' && <Radio className="w-3 h-3 text-amber-400" />}
    {format === 'digital' && <FileAudio className="w-3 h-3 text-emerald-400" />}
    <span>{format}</span>
  </span>
);

export const CheckoutPage: React.FC = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const {
    cart,
    cartSubtotal,
    checkoutCart,
    reloadCollection,
    reloadOrders,
    showToast,
  } = useStore();

  const [buyerEmail, setBuyerEmail] = useState('');
  const [tipAmount, setTipAmount] = useState<number>(2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  // Physical shipping address state
  const [shippingName, setShippingName] = useState(profile?.displayName || 'Independent Listener');
  const [shippingAddress, setShippingAddress] = useState('142 Analog Way, Apt 3B');
  const [shippingCity, setShippingCity] = useState('Brooklyn');
  const [shippingState, setShippingState] = useState('NY');
  const [shippingZip, setShippingZip] = useState('11201');
  const [shippingCountry, setShippingCountry] = useState('United States');

  useEffect(() => {
    const defaultEmail = user?.email || profile?.email || '';
    if (defaultEmail && !buyerEmail) {
      setBuyerEmail(defaultEmail);
    }
  }, [user, profile, buyerEmail]);

  const hasPhysicalItems = cart.some((item) => item.format !== 'digital');
  const shippingFee = hasPhysicalItems ? 5.0 : 0.0;
  const totalDue = Number((cartSubtotal + tipAmount + shippingFee).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    const trimmedEmail = buyerEmail.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address for your simulated receipt.');
      return;
    }

    if (cart.length === 0) {
      setError('Your cart is empty. Add a release before checking out.');
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await checkoutCart({
        buyerEmail: trimmedEmail,
        tipAmount,
      });
      setCompletedOrder(order);
      showToast(`Simulated order ${order.orderNumber} completed.`, 'success');
      await Promise.allSettled([reloadCollection(), reloadOrders()]);
    } catch (err: any) {
      const msg = err?.message || 'Could not complete simulated checkout.';
      setError(msg);
      showToast(msg, 'info');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#242424] pb-4">
          <div className="space-y-1">
            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Cart</span>
            </Link>
            <h1 className="font-serif text-3xl font-bold text-[#F5F1EA]">
              Simulated Checkout
            </h1>
          </div>
        </div>

        {/* Mandatory Demo Banner */}
        <div
          role="note"
          className="rounded-xl bg-[#241C14] border border-[#F28C45]/35 px-4 py-3 flex items-center gap-3 text-xs text-[#F28C45]"
        >
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <p className="font-mono leading-relaxed">
            Simulated Checkout — Demo Environment Only. Do not enter real payment or card details.
          </p>
        </div>

        {/* Unauthenticated Gate */}
        {!authLoading && !user ? (
          <div className="py-16 px-6 text-center rounded-2xl bg-[#161616] border border-[#262626] max-w-lg mx-auto space-y-5">
            <div className="w-12 h-12 rounded-full bg-[#222222] text-[#F28C45] flex items-center justify-center mx-auto border border-[#333333]">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                Sign in to complete your simulated purchase
              </h2>
              <p className="text-xs text-[#A5A5A5] leading-relaxed">
                Sign in or register an account so your order receipt and digital releases persist in your Needle collection.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/auth"
                className="px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-semibold text-xs transition-colors"
              >
                Sign In / Register
              </Link>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-full bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F1EA] text-xs font-medium border border-[#333333] transition-colors"
              >
                Return to Catalogue
              </Link>
            </div>
          </div>
        ) : completedOrder ? (
          /* Order Confirmation Card */
          <div className="rounded-2xl bg-[#181818] border border-emerald-500/30 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242424] pb-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    Simulated Order Confirmed
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                    Thank you for supporting independent music
                  </h2>
                  <p className="text-xs text-[#A5A5A5]">
                    Your releases have been unlocked in your Needle collection.
                  </p>
                </div>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] font-mono text-xs">
                <span className="text-[#6B6B6B] block text-[10px] uppercase">Order Number</span>
                <span className="text-[#F5F1EA] font-semibold">{completedOrder.orderNumber}</span>
              </div>
            </div>

            {/* Simulated Receipt Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
                <Receipt className="w-4 h-4 text-[#F28C45]" />
                <span>Simulated Receipt</span>
              </div>

              <div className="rounded-xl bg-[#131313] border border-[#242424] divide-y divide-[#222222]">
                {completedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.coverUrl && (
                        <img
                          src={item.coverUrl}
                          alt={item.albumTitle}
                          className="w-12 h-12 rounded-lg object-cover border border-[#2E2E2E] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-serif text-sm font-semibold text-[#F5F1EA] truncate">
                          {item.albumTitle}
                        </p>
                        <p className="text-xs text-[#A5A5A5] truncate">
                          {item.artistName}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <FormatBadge format={item.format} />
                          <span className="text-[11px] font-mono text-[#6B6B6B]">
                            Qty {item.quantity}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="font-mono text-sm font-semibold text-[#F5F1EA] shrink-0">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#131313] border border-[#242424] space-y-2 text-xs font-mono">
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Receipt Email</span>
                  <span className="text-[#F5F1EA]">{completedOrder.buyerEmail}</span>
                </div>
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Payment Provider</span>
                  <span className="text-[#F5F1EA] uppercase">{completedOrder.paymentProvider}</span>
                </div>
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Status</span>
                  <span className="text-emerald-400">Simulated Completed</span>
                </div>
                <div className="border-t border-[#242424] pt-2 flex justify-between text-sm font-bold text-[#F5F1EA]">
                  <span>Total Simulated Paid</span>
                  <span className="text-emerald-400">
                    ${completedOrder.totalAmount.toFixed(2)} {completedOrder.currency}
                  </span>
                </div>

                {completedOrder.items.some((it) => it.format !== 'digital') && (
                  <div className="border-t border-[#242424] pt-2.5 text-xs font-mono text-[#A5A5A5] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#D0CBC3]">
                      <Truck className="w-3.5 h-3.5 text-[#F28C45]" />
                      <span>Physical Delivery Destination:</span>
                    </div>
                    <p className="text-[#F5F1EA] pl-5">
                      {shippingName} &bull; {shippingAddress}, {shippingCity}, {shippingState} {shippingZip}
                    </p>
                    <p className="text-[11px] text-[#6B6B6B] pl-5">
                      Status: Preparing in artist studio &bull; Carrier tracking will be assigned upon packaging.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/collection"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-bold text-xs transition-colors"
              >
                <span>Open My Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/orders"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#222222] hover:bg-[#2A2A2A] border border-[#333333] text-xs font-medium text-[#F5F1EA] transition-colors"
              >
                <span>View All Orders</span>
              </Link>
              <Link
                to="/"
                className="px-4 py-3 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
              >
                Continue Exploring
              </Link>
            </div>
          </div>
        ) : cart.length === 0 ? (
          /* Empty Cart during checkout */
          <div className="py-16 px-6 text-center rounded-2xl bg-[#161616] border border-[#262626] max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#222222] text-[#F28C45] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                Nothing in your cart yet
              </h2>
              <p className="text-xs text-[#A5A5A5]">
                Add one or more releases from the catalogue before checking out.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-semibold text-xs transition-colors"
              >
                Explore Catalogue
              </Link>
              <Link
                to="/orders"
                className="px-5 py-2.5 rounded-full bg-[#222222] hover:bg-[#2A2A2A] border border-[#333333] text-xs font-medium text-[#F5F1EA] transition-colors"
              >
                Order History
              </Link>
            </div>
          </div>
        ) : (
          /* Checkout Form + Cart Summary */
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            <div className="lg:col-span-3 space-y-6">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3.5 flex items-start gap-3 text-xs text-red-200"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>{error}</p>
                    <div className="flex gap-3 pt-1 font-mono text-[11px]">
                      <Link to="/collection" className="text-[#F28C45] hover:underline">
                        View Collection
                      </Link>
                      <Link to="/cart" className="text-[#D0CBC3] hover:underline">
                        Edit Cart
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* Buyer Email */}
              <div className="rounded-2xl bg-[#181818] border border-[#262626] p-6 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                  Listener Receipt Details
                </h2>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-email"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Simulated Receipt Email
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="listener@needle.fm"
                    className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                  <p className="text-[11px] text-[#6B6B6B]">
                    Used solely to label your simulated order confirmation record.
                  </p>
                </div>
              </div>

              {/* Physical Delivery Address (when cart contains vinyl, cassette, or merch) */}
              {hasPhysicalItems && (
                <div className="rounded-2xl bg-[#181818] border border-[#262626] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#F28C45]" />
                      <h2 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                        Physical Delivery Address
                      </h2>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 font-semibold">
                      +$5.00 Flat Shipping
                    </span>
                  </div>

                  <div className="space-y-3 text-xs font-mono">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-[#A5A5A5]">Recipient Full Name</label>
                      <input
                        type="text"
                        required
                        value={shippingName}
                        onChange={(e) => setShippingName(e.target.value)}
                        placeholder="Your Full Name"
                        className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3.5 py-2 text-sm text-[#F5F1EA] font-sans"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-[#A5A5A5]">Street Address</label>
                      <input
                        type="text"
                        required
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Street Address, Apt / Suite"
                        className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3.5 py-2 text-sm text-[#F5F1EA] font-sans"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase text-[#A5A5A5]">City</label>
                        <input
                          type="text"
                          required
                          value={shippingCity}
                          onChange={(e) => setShippingCity(e.target.value)}
                          placeholder="City"
                          className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3 py-2 text-xs text-[#F5F1EA]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase text-[#A5A5A5]">State / Prov</label>
                        <input
                          type="text"
                          required
                          value={shippingState}
                          onChange={(e) => setShippingState(e.target.value)}
                          placeholder="State"
                          className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3 py-2 text-xs text-[#F5F1EA]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase text-[#A5A5A5]">Postal Code</label>
                        <input
                          type="text"
                          required
                          value={shippingZip}
                          onChange={(e) => setShippingZip(e.target.value)}
                          placeholder="ZIP"
                          className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3 py-2 text-xs text-[#F5F1EA]"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#6B6B6B]">
                    Physical vinyl pressings and merchandise are packaged at the artist studio and dispatched via standard post.
                  </p>
                </div>
              )}

              {/* Optional Artist Support Tip */}
              <div className="rounded-2xl bg-[#181818] border border-[#262626] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-400" />
                    <h2 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                      Optional Artist Support Tip
                    </h2>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#F28C45]">
                    +${tipAmount.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[0, 2, 5, 10].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTipAmount(preset)}
                      className={`py-2 rounded-xl text-xs font-mono border transition-colors ${
                        tipAmount === preset
                          ? 'bg-[#F28C45] text-[#111111] border-[#F28C45] font-bold'
                          : 'bg-[#121212] text-[#A5A5A5] border-[#2C2C2C] hover:text-[#F5F1EA]'
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-[#6B6B6B]">
                  No credit card, bank details, or real payment processing is performed on Needle.
                </p>
              </div>
            </div>

            {/* Cart Summary & Submit */}
            <aside className="lg:col-span-2 rounded-2xl bg-[#181818] border border-[#2C2C2C] p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA] border-b border-[#242424] pb-3">
                Cart Summary
              </h2>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.album?.coverUrl && (
                        <img
                          src={item.album.coverUrl}
                          alt={item.album.title}
                          className="w-10 h-10 rounded-lg object-cover border border-[#2C2C2C] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-[#F5F1EA] truncate">
                          {item.album?.title || 'Release'}
                        </p>
                        <p className="text-[10px] font-mono text-[#A5A5A5] uppercase">
                          {item.format} x{item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[#F5F1EA] shrink-0">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#242424] pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Releases Subtotal</span>
                  <span className="text-[#F5F1EA]">${cartSubtotal.toFixed(2)}</span>
                </div>
                {hasPhysicalItems && (
                  <div className="flex justify-between text-[#A5A5A5]">
                    <span>Flat Rate Physical Shipping</span>
                    <span className="text-[#F5F1EA]">${shippingFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Artist Tip</span>
                  <span className="text-[#F28C45]">+${tipAmount.toFixed(2)}</span>
                </div>
                <div className="border-t border-[#242424] pt-3 flex justify-between text-base font-bold text-[#F5F1EA]">
                  <span>Simulated Total</span>
                  <span className="text-emerald-400">${totalDue.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-60 text-[#111111] font-bold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#F28C45]/15"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-[#111111] border-t-transparent animate-spin" />
                    <span>Completing Simulated Order...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Simulated Purchase</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
};
