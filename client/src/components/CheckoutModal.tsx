import React, { useState } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Disc,
  Radio,
  FileAudio,
  CheckCircle2,
  Heart,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Truck,
  MapPin,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';

interface CheckoutModalContentProps {
  navigate: ((to: string) => void) | null;
}

const CheckoutModalContent: React.FC<CheckoutModalContentProps> = ({ navigate }) => {
  const {
    checkoutModalOpen,
    checkoutAlbum,
    checkoutFormat,
    closeCheckout,
    completePurchase,
    setActiveTab,
  } = useStore();

  const { playTrack } = usePlayer();
  const { user, profile } = useAuth();

  const defaultEmail = user?.email || profile?.email || 'listener@needle.fm';

  const [selectedFormat, setSelectedFormat] = useState<'digital' | 'vinyl' | 'cassette'>(checkoutFormat);
  const [tip, setTip] = useState<number>(2.0);
  const [buyerEmail, setBuyerEmail] = useState<string>(defaultEmail);
  const [isProcessing, setIsProcessing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Physical shipping address state
  const [shippingName, setShippingName] = useState(profile?.displayName || 'Independent Listener');
  const [shippingAddress, setShippingAddress] = useState('142 Analog Way, Apt 3B');
  const [shippingCity, setShippingCity] = useState('Brooklyn');
  const [shippingState, setShippingState] = useState('NY');
  const [shippingZip, setShippingZip] = useState('11201');
  const [shippingCountry, setShippingCountry] = useState('United States');

  // Sync format and buyer email with initial props when opened
  React.useEffect(() => {
    setSelectedFormat(checkoutFormat);
    setPurchaseSuccess(false);
    setErrorMessage(null);
    setBuyerEmail(user?.email || profile?.email || 'listener@needle.fm');
  }, [checkoutModalOpen, checkoutFormat, user?.email, profile?.email]);

  if (!checkoutModalOpen || !checkoutAlbum) return null;

  const isPhysical = selectedFormat === 'vinyl' || selectedFormat === 'cassette';
  const shippingFee = isPhysical ? 5.0 : 0.0;

  const basePrice =
    selectedFormat === 'vinyl'
      ? checkoutAlbum.vinylPrice || 26.0
      : selectedFormat === 'cassette'
      ? checkoutAlbum.cassettePrice || 14.0
      : checkoutAlbum.price;

  const totalPrice = Number((basePrice + tip + shippingFee).toFixed(2));

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      await completePurchase({
        format: selectedFormat,
        tip,
        buyerEmail,
      });
      setPurchaseSuccess(true);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not complete simulated purchase.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGoToCollection = () => {
    closeCheckout();
    if (navigate) {
      navigate('/collection');
    } else {
      setActiveTab('collection');
    }
  };

  const handlePlayNow = () => {
    if (checkoutAlbum && checkoutAlbum.tracks.length > 0) {
      playTrack(checkoutAlbum, checkoutAlbum.tracks[0]);
    }
    closeCheckout();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="fixed inset-0" onClick={closeCheckout} />

      <div className="relative z-10 w-full max-w-lg bg-[#181818] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden my-auto">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626] bg-[#141414]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#F28C45]" />
            <span className="font-serif text-base font-semibold text-[#F5F1EA]">
              Direct Artist Purchase
            </span>
          </div>
          <button
            onClick={closeCheckout}
            className="p-1.5 rounded-full text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* COMPLIANCE DISCLAIMER BANNER */}
        <div className="bg-[#241C14] border-b border-[#F28C45]/20 px-6 py-2.5 flex items-center gap-2 text-xs text-[#F28C45]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <p className="font-mono text-[11px]">
            Simulated Demo Purchase — No real payment processed. Supporting independent artists.
          </p>
        </div>

        {purchaseSuccess ? (
          /* Celebratory Purchase Success State */
          <div className="p-8 text-center space-y-5 animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                Thank You for Supporting the Music!
              </h3>
              <p className="text-xs text-[#A5A5A5]">
                "{checkoutAlbum.title}" has been permanently added to your personal collection.
              </p>
            </div>

            {/* Receipt Summary */}
            <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] text-left space-y-2 text-xs font-mono">
              <div className="flex justify-between text-[#A5A5A5]">
                <span>Format:</span>
                <span className="text-[#F5F1EA] uppercase">{selectedFormat} Edition</span>
              </div>
              <div className="flex justify-between text-[#A5A5A5]">
                <span>Base Price:</span>
                <span className="text-[#F5F1EA]">${basePrice.toFixed(2)}</span>
              </div>
              {isPhysical && (
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Physical Shipping:</span>
                  <span className="text-[#F5F1EA]">+${shippingFee.toFixed(2)}</span>
                </div>
              )}
              {tip > 0 && (
                <div className="flex justify-between text-[#A5A5A5]">
                  <span>Direct Artist Tip:</span>
                  <span className="text-[#F28C45]">+${tip.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-[#262626] pt-2 flex justify-between font-bold text-sm text-[#F5F1EA]">
                <span>Total Demo Paid:</span>
                <span className="text-emerald-400">${totalPrice.toFixed(2)}</span>
              </div>

              {isPhysical && (
                <div className="pt-2 border-t border-[#262626] text-[11px] text-[#A5A5A5] space-y-1">
                  <div className="flex items-center gap-1.5 text-[#D0CBC3]">
                    <Truck className="w-3.5 h-3.5 text-[#F28C45]" />
                    <span>Shipping Destination:</span>
                  </div>
                  <p className="text-[#F5F1EA] pl-5">
                    {shippingName} &bull; {shippingAddress}, {shippingCity}, {shippingState} {shippingZip}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={handlePlayNow}
                className="w-full sm:flex-1 py-3 rounded-xl bg-[#F28C45] hover:bg-[#E07B34] text-black font-bold text-xs transition-all shadow-md"
              >
                Play Record Now
              </button>
              <button
                onClick={handleGoToCollection}
                className="w-full sm:flex-1 py-3 rounded-xl bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F1EA] text-xs font-medium border border-[#333333] transition-colors"
              >
                Go to Collection
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleConfirmPurchase} className="p-6 space-y-5">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-200"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
            
            {/* Album Summary Card */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#141414] border border-[#262626]">
              <img
                src={checkoutAlbum.coverUrl}
                alt={checkoutAlbum.title}
                className="w-14 h-14 rounded-lg object-cover border border-[#333333] shrink-0"
              />
              <div className="overflow-hidden flex-1">
                <p className="text-sm font-semibold text-[#F5F1EA] truncate">
                  {checkoutAlbum.title}
                </p>
                <p className="text-xs text-[#F28C45] truncate">
                  by {checkoutAlbum.artistName}
                </p>
                <span className="text-[10px] font-mono text-[#A5A5A5]">
                  {checkoutAlbum.genre} • {checkoutAlbum.tracks.length} tracks
                </span>
              </div>
            </div>

            {/* Format Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
                Select Edition Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFormat('digital')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                    selectedFormat === 'digital'
                      ? 'bg-[#222222] border-[#F28C45] text-[#F5F1EA]'
                      : 'bg-[#141414] border-[#262626] text-[#A5A5A5] hover:border-[#383838]'
                  }`}
                >
                  <FileAudio className="w-4 h-4 mb-1 text-[#F28C45]" />
                  <span className="text-xs font-semibold">Digital</span>
                  <span className="text-[11px] font-mono text-[#F28C45]">
                    ${checkoutAlbum.price.toFixed(2)}
                  </span>
                </button>

                {checkoutAlbum.vinylPrice && (
                  <button
                    type="button"
                    onClick={() => setSelectedFormat('vinyl')}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                      selectedFormat === 'vinyl'
                        ? 'bg-[#222222] border-[#F28C45] text-[#F5F1EA]'
                        : 'bg-[#141414] border-[#262626] text-[#A5A5A5] hover:border-[#383838]'
                    }`}
                  >
                    <Disc className="w-4 h-4 mb-1 text-[#F28C45]" />
                    <span className="text-xs font-semibold">Vinyl 12"</span>
                    <span className="text-[11px] font-mono text-[#F28C45]">
                      ${checkoutAlbum.vinylPrice.toFixed(2)}
                    </span>
                  </button>
                )}

                {checkoutAlbum.cassettePrice && (
                  <button
                    type="button"
                    onClick={() => setSelectedFormat('cassette')}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                      selectedFormat === 'cassette'
                        ? 'bg-[#222222] border-[#F28C45] text-[#F5F1EA]'
                        : 'bg-[#141414] border-[#262626] text-[#A5A5A5] hover:border-[#383838]'
                    }`}
                  >
                    <Radio className="w-4 h-4 mb-1 text-amber-400" />
                    <span className="text-xs font-semibold">Cassette</span>
                    <span className="text-[11px] font-mono text-[#F28C45]">
                      ${checkoutAlbum.cassettePrice.toFixed(2)}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Direct Artist Tip / Pay More */}
            <div className="space-y-2 p-3.5 rounded-xl bg-[#151515] border border-[#262626]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[#A5A5A5] flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                  <span>Direct Artist Tip:</span>
                </span>
                <span className="font-mono font-semibold text-[#F28C45]">
                  +${tip.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[0, 2, 5, 10].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setTip(amount)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono transition-all ${
                      tip === amount
                        ? 'bg-[#F28C45] text-black font-bold'
                        : 'bg-[#222222] text-[#A5A5A5] hover:text-[#F5F1EA]'
                    }`}
                  >
                    ${amount}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[#6B6B6B]">
                100% of fan contributions go straight to {checkoutAlbum.artistName}.
              </p>
            </div>

            {/* Physical Shipping Address (when vinyl or cassette selected) */}
            {isPhysical && (
              <div className="space-y-3 p-3.5 rounded-xl bg-[#151515] border border-[#262626]">
                <div className="flex items-center justify-between text-xs font-mono text-[#D0CBC3]">
                  <span className="flex items-center gap-1.5 uppercase tracking-wider text-[#A5A5A5]">
                    <Truck className="w-3.5 h-3.5 text-[#F28C45]" />
                    <span>Physical Delivery Address</span>
                  </span>
                  <span className="text-emerald-400 font-semibold">+$5.00 Shipping</span>
                </div>

                <div className="space-y-2 text-xs">
                  <input
                    type="text"
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Recipient Full Name"
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-1.5 text-xs text-[#F5F1EA] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Street Address"
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-1.5 text-xs text-[#F5F1EA] focus:outline-none"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="City"
                      className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F1EA] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={shippingState}
                      onChange={(e) => setShippingState(e.target.value)}
                      placeholder="State / Prov"
                      className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F1EA] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={shippingZip}
                      onChange={(e) => setShippingZip(e.target.value)}
                      placeholder="ZIP / Postal"
                      className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-2.5 py-1.5 text-xs text-[#F5F1EA] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Buyer Contact */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
                Simulated Fan Email
              </label>
              <input
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                required
                className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-3.5 py-2 text-xs text-[#F5F1EA] focus:outline-none"
              />
            </div>

            {/* Total and Submit */}
            <div className="pt-2 border-t border-[#262626] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono text-[#A5A5A5]">Total Simulated:</p>
                <p className="text-lg font-mono font-bold text-[#F5F1EA]">
                  ${totalPrice.toFixed(2)}
                </p>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="px-6 py-3 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-bold text-xs tracking-wide transition-all shadow-lg shadow-[#F28C45]/20 flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                    <span>Processing Demo...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Demo Purchase</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};

const CheckoutModalWithRouter: React.FC = () => {
  const navigate = useNavigate();
  return <CheckoutModalContent navigate={navigate} />;
};

export const CheckoutModal: React.FC = () => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <CheckoutModalWithRouter />;
  }
  return <CheckoutModalContent navigate={null} />;
};
