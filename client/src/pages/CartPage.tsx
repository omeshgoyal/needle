import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Disc,
  FileAudio,
  Lock,
  Minus,
  Plus,
  Radio,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { ReleaseFormat } from '../types';

const FORMAT_LABELS: Record<ReleaseFormat, string> = {
  digital: 'Digital Lossless',
  vinyl: 'Vinyl LP',
  cassette: 'Cassette Tape',
};

const FormatIcon: React.FC<{ format: ReleaseFormat }> = ({ format }) => {
  if (format === 'vinyl') return <Disc className="w-3.5 h-3.5 text-[#F28C45]" />;
  if (format === 'cassette') return <Radio className="w-3.5 h-3.5 text-amber-400" />;
  return <FileAudio className="w-3.5 h-3.5 text-emerald-400" />;
};

export const CartPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    showToast,
  } = useStore();

  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const handleQuantityChange = async (itemId: string, nextQty: number) => {
    setBusyItemId(itemId);
    try {
      await updateCartQuantity(itemId, nextQty);
    } catch (err: any) {
      showToast(err?.message || 'Could not update cart quantity.', 'info');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId: string, title: string) => {
    setBusyItemId(itemId);
    try {
      await removeFromCart(itemId);
      showToast(`Removed "${title}" from cart.`, 'info');
    } catch (err: any) {
      showToast(err?.message || 'Could not remove item from cart.', 'info');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearCart();
      showToast('Cart cleared.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Could not clear cart.', 'info');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242424] pb-5">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Catalogue</span>
            </Link>
            <h1 className="font-serif text-3xl font-bold text-[#F5F1EA] flex items-center gap-3">
              <ShoppingCart className="w-7 h-7 text-[#F28C45]" />
              <span>Your Cart</span>
            </h1>
            <p className="text-xs text-[#A5A5A5]">
              Review releases and editions before simulated direct-to-artist checkout.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <Link
                to="/orders"
                className="px-3.5 py-2 rounded-lg bg-[#181818] hover:bg-[#222222] border border-[#2C2C2C] text-xs font-mono text-[#D0CBC3] transition-colors"
              >
                Order History
              </Link>
            )}
            {cart.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                disabled={clearing}
                className="px-3.5 py-2 rounded-lg bg-[#181818] hover:bg-[#241A1A] border border-[#2C2C2C] hover:border-red-500/40 text-xs font-mono text-[#A5A5A5] hover:text-red-300 transition-colors disabled:opacity-50"
              >
                {clearing ? 'Clearing...' : 'Clear Cart'}
              </button>
            )}
          </div>
        </div>

        {/* Auth Prompt when unauthenticated */}
        {!authLoading && !user && cart.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-2xl bg-[#161616] border border-[#262626] max-w-lg mx-auto space-y-5">
            <div className="w-12 h-12 rounded-full bg-[#222222] text-[#F28C45] flex items-center justify-center mx-auto border border-[#333333]">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                Sign in to manage your cart
              </h2>
              <p className="text-xs text-[#A5A5A5] leading-relaxed">
                Your cart, simulated orders, and lossless collection are saved directly to your Needle listener account.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/auth"
                className="px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-semibold text-xs transition-colors"
              >
                Sign In / Create Account
              </Link>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-full bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F1EA] text-xs font-medium border border-[#333333] transition-colors"
              >
                Explore Releases
              </Link>
            </div>
          </div>
        ) : cart.length === 0 ? (
          /* Empty Cart */
          <div className="py-16 px-6 text-center rounded-2xl bg-[#161616] border border-[#262626] max-w-lg mx-auto space-y-5">
            <div className="w-12 h-12 rounded-full bg-[#222222] text-[#F28C45] flex items-center justify-center mx-auto border border-[#333333]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                Your cart is empty
              </h2>
              <p className="text-xs text-[#A5A5A5] leading-relaxed">
                Browse independent albums, limited vinyl pressings, and cassette editions to add them to your cart.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-semibold text-xs transition-colors"
              >
                <span>Browse Catalogue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          /* Cart Items + Summary Grid */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => {
                const album = item.album;
                const albumPath = `/album/${album?.slug || item.albumId}`;
                const isBusy = busyItemId === item.id;
                const isDigital = item.format === 'digital';
                const lineTotal = (item.unitPrice * item.quantity).toFixed(2);

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-2xl bg-[#181818] border border-[#262626] flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <Link
                        to={albumPath}
                        className="w-20 h-20 rounded-xl overflow-hidden border border-[#2E2E2E] shrink-0 bg-[#121212]"
                      >
                        {album?.coverUrl && (
                          <img
                            src={album.coverUrl}
                            alt={album.title}
                            className="w-full h-full object-cover hover:scale-105 transition-transform"
                          />
                        )}
                      </Link>

                      <div className="min-w-0 space-y-1">
                        <Link
                          to={albumPath}
                          className="font-serif text-base font-semibold text-[#F5F1EA] hover:text-[#F28C45] transition-colors block truncate"
                        >
                          {album?.title || 'Independent Release'}
                        </Link>
                        <p className="text-xs text-[#A5A5A5] truncate">
                          {album?.artistName || 'Independent Artist'}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#121212] border border-[#2C2C2C] text-[11px] font-mono text-[#D0CBC3]">
                            <FormatIcon format={item.format} />
                            <span>{FORMAT_LABELS[item.format]}</span>
                          </span>
                          <span className="text-xs font-mono text-[#A5A5A5]">
                            ${item.unitPrice.toFixed(2)} each
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#242424]">
                      {/* Quantity Control */}
                      {isDigital ? (
                        <div className="px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[11px] font-mono text-[#A5A5A5]">
                          Qty: 1 (Digital)
                        </div>
                      ) : (
                        <div className="inline-flex items-center rounded-lg bg-[#141414] border border-[#2C2C2C]">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-2 text-[#A5A5A5] hover:text-[#F5F1EA] disabled:opacity-40"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono font-semibold text-[#F5F1EA]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-2 text-[#A5A5A5] hover:text-[#F5F1EA] disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="text-right min-w-[68px]">
                        <p className="font-mono text-sm font-bold text-[#F5F1EA]">
                          ${lineTotal}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemove(item.id, album?.title || 'Release')}
                        aria-label={`Remove ${album?.title || 'item'} from cart`}
                        className="p-2 rounded-lg text-[#6B6B6B] hover:text-rose-400 hover:bg-[#222222] transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <aside className="rounded-2xl bg-[#181818] border border-[#2C2C2C] p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA] border-b border-[#242424] pb-3">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Items ({cartCount})</span>
                  <span className="text-[#F5F1EA]">${cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Processing Fee</span>
                  <span className="text-emerald-400">$0.00 (Demo)</span>
                </div>
                <div className="border-t border-[#242424] pt-3 flex justify-between text-base font-bold text-[#F5F1EA]">
                  <span>Subtotal</span>
                  <span className="text-[#F28C45]">${cartSubtotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#241C14] border border-[#F28C45]/25 p-3 flex items-start gap-2.5 text-[11px] text-[#F28C45]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  Simulated checkout only. No real card or financial credentials are collected.
                </p>
              </div>

              <Link
                to="/checkout"
                className="w-full py-3 px-5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-bold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#F28C45]/15"
              >
                <span>Proceed to Simulated Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
