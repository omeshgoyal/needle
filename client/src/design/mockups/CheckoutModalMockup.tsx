import React, { useState } from 'react';
import { X, CheckCircle, Info, Download, Disc, Music, ShieldCheck } from 'lucide-react';
import { Album } from '../../types';
import { VinylFormatIcon, CassetteFormatIcon, DigitalFormatIcon } from '../icons';

interface CheckoutModalProps {
  album: Album;
  isOpen: boolean;
  onClose: () => void;
  onCompletePurchase?: (details: {
    albumId: string;
    format: 'digital' | 'vinyl' | 'cassette';
    pricePaid: number;
    email: string;
  }) => Promise<void> | void;
}

export const CheckoutModalMockup: React.FC<CheckoutModalProps> = ({
  album,
  isOpen,
  onClose,
  onCompletePurchase,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'digital' | 'vinyl' | 'cassette'>('digital');
  const [email, setEmail] = useState('');
  const [customPrice, setCustomPrice] = useState<number>(album.price);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const basePrice =
    selectedFormat === 'vinyl'
      ? album.vinylPrice || 28
      : selectedFormat === 'cassette'
      ? album.cassettePrice || 14
      : album.price;

  const effectivePrice = Math.max(customPrice, basePrice);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onCompletePurchase?.({
        albumId: album.id,
        format: selectedFormat,
        pricePaid: effectivePrice,
        email: email || 'fan@needle.audio',
      });
      setIsSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#1A1A1A] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout"
          className="absolute top-5 right-5 p-1.5 rounded-full text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#262626] transition-colors"
        >
          <X size={18} />
        </button>

        {!isSuccess ? (
          <div>
            {/* Hackathon Compliance Disclosure Banner */}
            <div className="mb-6 flex items-start gap-2.5 p-3 rounded-xl bg-[#F28C45]/10 border border-[#F28C45]/30 text-[#FDBA74] text-xs">
              <Info size={16} className="shrink-0 mt-0.5 text-[#F28C45]" />
              <p className="leading-relaxed">
                <strong className="font-semibold">Demo Purchase Mode:</strong> No real payment is processed. Simulated direct-to-artist checkout demonstrating fan-funded economics.
              </p>
            </div>

            {/* Album Header Summary */}
            <div className="flex items-center gap-4 pb-5 border-b border-[#282828] mb-6">
              <img
                src={album.coverUrl}
                alt={album.title}
                className="w-16 h-16 rounded-lg object-cover border border-[#333333] shadow-md shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A5A5A5] block">
                  Support {album.artistName}
                </span>
                <h3 className="font-serif text-lg font-semibold text-[#F5F1EA] truncate">
                  {album.title}
                </h3>
                <span className="text-xs text-[#A5A5A5]">{album.genre}</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Format Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A5A5A5] mb-2.5">
                  Select Format
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* Digital */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFormat('digital');
                      setCustomPrice(album.price);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                      selectedFormat === 'digital'
                        ? 'bg-[#F28C45]/15 border-[#F28C45] text-[#F5F1EA]'
                        : 'bg-[#202020] border-[#2A2A2A] text-[#A5A5A5] hover:border-[#383838]'
                    }`}
                  >
                    <DigitalFormatIcon size={20} className="mb-1 text-[#F28C45]" />
                    <span className="text-xs font-semibold">Digital FLAC</span>
                    <span className="font-mono text-[11px] mt-0.5 text-[#F5F1EA]">
                      ${album.price.toFixed(2)}
                    </span>
                  </button>

                  {/* Vinyl */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFormat('vinyl');
                      setCustomPrice(album.vinylPrice || 28);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                      selectedFormat === 'vinyl'
                        ? 'bg-[#F28C45]/15 border-[#F28C45] text-[#F5F1EA]'
                        : 'bg-[#202020] border-[#2A2A2A] text-[#A5A5A5] hover:border-[#383838]'
                    }`}
                  >
                    <VinylFormatIcon size={20} className="mb-1 text-[#F28C45]" />
                    <span className="text-xs font-semibold">12" Vinyl</span>
                    <span className="font-mono text-[11px] mt-0.5 text-[#F5F1EA]">
                      ${(album.vinylPrice || 28).toFixed(2)}
                    </span>
                  </button>

                  {/* Cassette */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFormat('cassette');
                      setCustomPrice(album.cassettePrice || 14);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                      selectedFormat === 'cassette'
                        ? 'bg-[#F28C45]/15 border-[#F28C45] text-[#F5F1EA]'
                        : 'bg-[#202020] border-[#2A2A2A] text-[#A5A5A5] hover:border-[#383838]'
                    }`}
                  >
                    <CassetteFormatIcon size={20} className="mb-1 text-[#F28C45]" />
                    <span className="text-xs font-semibold">Cassette</span>
                    <span className="font-mono text-[11px] mt-0.5 text-[#F5F1EA]">
                      ${(album.cassettePrice || 14).toFixed(2)}
                    </span>
                  </button>
                </div>
              </div>

              {/* 2. Bandcamp-style "Name Your Price" Fan Bonus */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#A5A5A5]">
                    Support the Artist (Name Your Price)
                  </label>
                  <span className="text-[11px] text-[#A5A5A5]">Min ${basePrice.toFixed(2)}</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#A5A5A5]">
                    $
                  </span>
                  <input
                    type="number"
                    min={basePrice}
                    step="0.5"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(Number(e.target.value))}
                    className="w-full bg-[#141414] border border-[#2E2E2E] focus:border-[#F28C45] focus:outline-none rounded-xl pl-8 pr-4 py-2.5 font-mono text-sm text-[#F5F1EA] transition-colors"
                  />
                </div>
                <p className="text-[11px] text-[#6E6E6E] mt-1">
                  Pay more if you wish — 100% of direct fan contributions reach independent artists.
                </p>
              </div>

              {/* 3. Fan Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A5A5A5] mb-1.5">
                  Fan Email (for download link & receipt)
                </label>
                <input
                  type="email"
                  required
                  placeholder="listener@needle.audio"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#141414] border border-[#2E2E2E] focus:border-[#F28C45] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] transition-colors"
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-[#F28C45] hover:bg-[#FF9E5C] text-black font-semibold text-sm transition-all shadow-[0_0_20px_rgba(242,140,69,0.35)] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
              >
                {isSubmitting ? (
                  <span>Authorizing simulated order...</span>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    <span>Pay ${effectivePrice.toFixed(2)} (Simulated)</span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Purchase Success State */
          <div className="py-8 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center mb-4">
              <CheckCircle size={36} />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
              Record in your collection!
            </h3>
            <p className="text-sm text-[#A5A5A5] max-w-sm mt-1.5 mb-6 font-sans leading-relaxed">
              You own <strong className="text-[#F5F1EA]">{album.title}</strong> in {selectedFormat}. Thank you for directly supporting independent sound creators.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-[#252525] hover:bg-[#303030] text-xs font-semibold text-[#F5F1EA] transition-all"
              >
                View in Collection
              </button>
              <a
                href={album.tracks[0]?.audioUrl || '#'}
                download={`${album.title}-FLAC.zip`}
                className="w-full py-3 rounded-xl bg-[#F28C45] hover:bg-[#FF9E5C] text-black text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(242,140,69,0.3)]"
              >
                <Download size={14} />
                <span>Download FLAC Files</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckoutModalMockup;
