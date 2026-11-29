import React, { useState } from 'react';
import { Search, Heart, Disc, Sparkles, ShoppingBag, X, Menu } from 'lucide-react';
import { useStore, TabType } from '../context/StoreContext';
import { NeedleLogo } from '../design/Logo';

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    wishlist,
    collection,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (tab: TabType) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#111111]/95 backdrop-blur-md border-b border-[#242424] px-4 lg:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <div onClick={() => handleNavClick('discover')} className="cursor-pointer">
          <NeedleLogo size="md" showSubtitle={true} />
        </div>

        {/* Global Search Bar (Desktop) */}
        <div className="hidden md:flex flex-1 max-w-md mx-6">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A5A5]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search albums, artists, or acoustic tags..."
              className="w-full bg-[#181818] border border-[#2C2C2C] focus:border-[#F28C45] rounded-full pl-10 pr-9 py-2 text-sm text-[#F5F1EA] placeholder-[#6B6B6B] focus:outline-none transition-all shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-[#F5F1EA]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1.5">
          <button
            onClick={() => handleNavClick('discover')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all ${
              activeTab === 'discover'
                ? 'bg-[#222222] text-[#F5F1EA] border border-[#3A3A3A]'
                : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#1A1A1A]'
            }`}
          >
            <Disc className="w-3.5 h-3.5" />
            <span>Discover</span>
          </button>

          {/* THE ONE BEAT POINT: Discover by Mood Engine */}
          <button
            onClick={() => handleNavClick('mood-engine')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'mood-engine'
                ? 'bg-[#F28C45] text-black shadow-lg shadow-[#F28C45]/20 font-bold'
                : 'bg-[#F28C45]/10 text-[#F28C45] border border-[#F28C45]/30 hover:bg-[#F28C45]/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
            <span>Mood Engine</span>
          </button>

          <button
            onClick={() => handleNavClick('wishlist')}
            className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all ${
              activeTab === 'wishlist'
                ? 'bg-[#222222] text-[#F5F1EA] border border-[#3A3A3A]'
                : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#1A1A1A]'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            <span>Wishlist</span>
            {wishlist.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-rose-500/20 text-rose-300 text-[10px] font-mono rounded-full border border-rose-500/30">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleNavClick('collection')}
            className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all ${
              activeTab === 'collection'
                ? 'bg-[#222222] text-[#F5F1EA] border border-[#3A3A3A]'
                : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#1A1A1A]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
            <span>Collection</span>
            {collection.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 text-[10px] font-mono rounded-full border border-emerald-500/30">
                {collection.length}
              </span>
            )}
          </button>
        </nav>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            onClick={() => handleNavClick('mood-engine')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#F28C45] text-black font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mood</span>
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#A5A5A5] hover:text-[#F5F1EA] rounded-lg bg-[#181818]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3 pt-3 border-t border-[#242424] flex flex-col gap-2">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A5A5]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search albums..."
              className="w-full bg-[#181818] border border-[#2C2C2C] rounded-lg pl-9 pr-3 py-2 text-sm text-[#F5F1EA] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleNavClick('discover')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
                activeTab === 'discover' ? 'bg-[#222222] text-[#F5F1EA]' : 'text-[#A5A5A5] bg-[#161616]'
              }`}
            >
              <Disc className="w-4 h-4" />
              <span>Discover</span>
            </button>
            <button
              onClick={() => handleNavClick('mood-engine')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ${
                activeTab === 'mood-engine' ? 'bg-[#F28C45] text-black' : 'bg-[#F28C45]/15 text-[#F28C45]'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Mood Engine</span>
            </button>
            <button
              onClick={() => handleNavClick('wishlist')}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium ${
                activeTab === 'wishlist' ? 'bg-[#222222] text-[#F5F1EA]' : 'text-[#A5A5A5] bg-[#161616]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" />
                <span>Wishlist</span>
              </span>
              <span className="text-[10px] font-mono text-rose-400">{wishlist.length}</span>
            </button>
            <button
              onClick={() => handleNavClick('collection')}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium ${
                activeTab === 'collection' ? 'bg-[#222222] text-[#F5F1EA]' : 'text-[#A5A5A5] bg-[#161616]'
              }`}
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-400" />
                <span>Collection</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400">{collection.length}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
