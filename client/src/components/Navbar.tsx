import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Compass,
  Disc,
  ExternalLink,
  Heart,
  ListMusic,
  LogOut,
  Menu,
  MessageSquare,
  Mic2,
  Receipt,
  Rss,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { NeedleLogo } from '../design/Logo';
import { SearchBar } from './SearchBar';

function getInitials(label: string): string {
  const cleaned = label.trim();
  if (!cleaned) return 'N';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export const Navbar: React.FC = () => {
  const { user, profile, artistProfile, signOut } = useAuth();
  const { wishlist, collection, cartCount } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const isDiscoverActive =
    location.pathname === '/' || location.pathname === '/discover';
  const isMoodActive =
    location.pathname === '/mood-discovery' || location.pathname === '/mood';
  const isArtist = Boolean(profile?.isArtist || artistProfile);

  const displayName =
    profile?.displayName ||
    profile?.username ||
    user?.email?.split('@')[0] ||
    'Account';

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    if (!accountMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const navLinkClass = (active: boolean) =>
    `relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-all ${
      active
        ? 'bg-[#222222] text-[#F5F1EA] border border-[#3A3A3A]'
        : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#1A1A1A] border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#111111]/95 backdrop-blur-md border-b border-[#242424] px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="shrink-0 focus:outline-none">
          <NeedleLogo size="md" showSubtitle={true} />
        </Link>

        {/* Global Search Bar (Desktop) */}
        <div className="hidden md:flex flex-1 max-w-sm lg:max-w-md mx-2 lg:mx-4">
          <SearchBar />
        </div>

        {/* Desktop Navigation & Account */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <nav aria-label="Main navigation" className="flex items-center gap-1">
            <NavLink to="/" end className={() => navLinkClass(isDiscoverActive)}>
              <Disc className="w-3.5 h-3.5" />
              <span>Discover</span>
            </NavLink>

            <NavLink
              to="/mood-discovery"
              className={() =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-all ${
                  isMoodActive
                    ? 'bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/40'
                    : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#1A1A1A] border border-transparent'
                }`
              }
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F28C45]" />
              <span>Mood Discovery</span>
            </NavLink>

            <NavLink
              to="/feed"
              className={({ isActive }: { isActive: boolean }) => navLinkClass(isActive)}
            >
              <Rss className="w-3.5 h-3.5 text-[#F28C45]" />
              <span>Feed</span>
            </NavLink>

            <NavLink
              to="/playlists"
              className={({ isActive }: { isActive: boolean }) => navLinkClass(isActive)}
            >
              <ListMusic className="w-3.5 h-3.5 text-[#A5A5A5]" />
              <span>Playlists</span>
            </NavLink>

            <NavLink
              to="/wishlist"
              className={({ isActive }: { isActive: boolean }) => navLinkClass(isActive)}
            >
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>Wishlist</span>
              {wishlist.length > 0 && (
                <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-300 text-[10px] font-mono leading-none rounded-full border border-rose-500/30">
                  {wishlist.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/collection"
              className={({ isActive }: { isActive: boolean }) => navLinkClass(isActive)}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
              <span>Collection</span>
              {collection.length > 0 && (
                <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-mono leading-none rounded-full border border-emerald-500/30">
                  {collection.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/cart"
              className={({ isActive }: { isActive: boolean }) => navLinkClass(isActive)}
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#F28C45]" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 bg-[#F28C45]/20 text-[#F28C45] text-[10px] font-mono leading-none rounded-full border border-[#F28C45]/30">
                  {cartCount}
                </span>
              )}
            </NavLink>
          </nav>

          {/* Divider */}
          <div className="h-5 w-px bg-[#262626] mx-1" />

          {/* Auth / Account Section */}
          {!user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="px-3 py-1.5 rounded-full text-xs font-medium text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#1A1A1A] transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F28C45] text-black hover:bg-[#ff9d5c] transition-colors whitespace-nowrap shadow-sm"
              >
                Join
              </Link>
            </div>
          ) : (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#181818] hover:bg-[#202020] border border-[#2C2C2C] text-xs text-[#F5F1EA] transition-colors"
              >
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={displayName}
                    className="w-6 h-6 rounded-full object-cover border border-[#333333] shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#2A1D15] text-[#F28C45] border border-[#F28C45]/30 flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                    {getInitials(displayName)}
                  </span>
                )}
                <span className="max-w-[108px] truncate font-medium">
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#A5A5A5] transition-transform ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 bg-[#181818] border border-[#2E2E2E] rounded-2xl shadow-2xl py-2 z-50 overflow-hidden"
                >
                  <div className="px-4 py-2.5 border-b border-[#242424]">
                    <p className="text-xs font-semibold text-[#F5F1EA] truncate">
                      {profile?.displayName || displayName}
                    </p>
                    <p className="text-[11px] font-mono text-[#8A857E] truncate">
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#A5A5A5]" />
                      <span>Profile &amp; Settings</span>
                    </Link>

                    {profile?.username && (
                      <Link
                        to={`/u/${profile.username}`}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center justify-between px-4 py-2 text-xs text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <UserIcon className="w-3.5 h-3.5 text-[#A5A5A5]" />
                          <span>Public Shelf</span>
                        </span>
                        <ExternalLink className="w-3 h-3 text-[#6B6B6B]" />
                      </Link>
                    )}

                    <Link
                      to="/orders"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[#A5A5A5]" />
                      <span>Order History</span>
                    </Link>

                    <Link
                      to="/messages"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#A5A5A5]" />
                      <span>Messages</span>
                    </Link>

                    <Link
                      to="/notifications"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#D0CBC3] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#A5A5A5]" />
                      <span>Notifications</span>
                    </Link>

                    {(user?.email?.includes('admin') || user?.id?.startsWith('admin')) && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#4ADE80] hover:bg-[#222222] transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span>Admin Console</span>
                      </Link>
                    )}

                    {isArtist ? (
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#F28C45] hover:bg-[#222222] transition-colors"
                      >
                        <Mic2 className="w-3.5 h-3.5" />
                        <span>Artist Studio</span>
                      </Link>
                    ) : (
                      <Link
                        to="/apply"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#F28C45] hover:bg-[#222222] transition-colors"
                      >
                        <Mic2 className="w-3.5 h-3.5" />
                        <span>Apply to Sell</span>
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-[#242424] pt-1 mt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-400 hover:bg-[#222222] transition-colors text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="relative p-2 text-[#D0CBC3] hover:text-[#F5F1EA] rounded-lg bg-[#181818] border border-[#262626]"
          >
            <ShoppingCart className="w-4 h-4 text-[#F28C45]" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#F28C45] text-black text-[10px] font-mono font-bold">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="p-2 text-[#A5A5A5] hover:text-[#F5F1EA] rounded-lg bg-[#181818] border border-[#262626]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3 pt-3 border-t border-[#242424] space-y-3">
          <SearchBar onSearchSubmit={() => setMobileMenuOpen(false)} />

          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
            <NavLink
              to="/"
              end
              className={() =>
                `flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isDiscoverActive
                    ? 'bg-[#222222] text-[#F5F1EA] border border-[#383838]'
                    : 'text-[#A5A5A5] bg-[#161616] border border-[#242424]'
                }`
              }
            >
              <Compass className="w-4 h-4 text-[#F28C45]" />
              <span>Discover</span>
            </NavLink>

            <NavLink
              to="/mood-discovery"
              className={() =>
                `flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isMoodActive
                    ? 'bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/40'
                    : 'text-[#A5A5A5] bg-[#161616] border border-[#242424]'
                }`
              }
            >
              <Sparkles className="w-4 h-4 text-[#F28C45]" />
              <span>Mood Discovery</span>
            </NavLink>

            <NavLink
              to="/wishlist"
              className={({ isActive }: { isActive: boolean }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isActive
                    ? 'bg-[#222222] text-[#F5F1EA] border border-[#383838]'
                    : 'text-[#A5A5A5] bg-[#161616] border border-[#242424]'
                }`
              }
            >
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" />
                <span>Wishlist</span>
              </span>
              {wishlist.length > 0 && (
                <span className="text-[10px] font-mono text-rose-300">
                  {wishlist.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/collection"
              className={({ isActive }: { isActive: boolean }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isActive
                    ? 'bg-[#222222] text-[#F5F1EA] border border-[#383838]'
                    : 'text-[#A5A5A5] bg-[#161616] border border-[#242424]'
                }`
              }
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-400" />
                <span>Collection</span>
              </span>
              {collection.length > 0 && (
                <span className="text-[10px] font-mono text-emerald-300">
                  {collection.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/cart"
              className={({ isActive }: { isActive: boolean }) =>
                `col-span-2 flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isActive
                    ? 'bg-[#222222] text-[#F5F1EA] border border-[#383838]'
                    : 'text-[#A5A5A5] bg-[#161616] border border-[#242424]'
                }`
              }
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#F28C45]" />
                <span>Shopping Cart</span>
              </span>
              {cartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#F28C45]/20 text-[#F28C45] text-[10px] font-mono">
                  {cartCount}
                </span>
              )}
            </NavLink>
          </nav>

          {/* Mobile Auth / Account Links */}
          <div className="pt-2 border-t border-[#222222]">
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/auth"
                  className="flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#181818] border border-[#2C2C2C] text-xs font-medium text-[#F5F1EA]"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#F28C45] text-black text-xs font-semibold"
                >
                  Join Needle
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-2 py-1.5">
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={displayName}
                      className="w-8 h-8 rounded-full object-cover border border-[#333333]"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-full bg-[#2A1D15] text-[#F28C45] border border-[#F28C45]/30 flex items-center justify-center text-xs font-mono font-bold">
                      {getInitials(displayName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F5F1EA] truncate">
                      {profile?.displayName || displayName}
                    </p>
                    <p className="text-[11px] font-mono text-[#8A857E] truncate">
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#161616] border border-[#242424] text-xs text-[#D0CBC3]"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#A5A5A5]" />
                    <span>Profile &amp; Settings</span>
                  </Link>

                  {profile?.username && (
                    <Link
                      to={`/u/${profile.username}`}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#161616] border border-[#242424] text-xs text-[#D0CBC3]"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#A5A5A5]" />
                      <span>Public Shelf</span>
                    </Link>
                  )}

                  <Link
                    to="/orders"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#161616] border border-[#242424] text-xs text-[#D0CBC3]"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#A5A5A5]" />
                    <span>Order History</span>
                  </Link>

                  <Link
                    to={isArtist ? '/dashboard' : '/profile'}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#161616] border border-[#242424] text-xs text-[#F28C45]"
                  >
                    <Mic2 className="w-3.5 h-3.5" />
                    <span>
                      {isArtist ? 'Artist Dashboard' : 'Activate Artist Studio'}
                    </span>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#181818] border border-rose-500/20 text-xs text-rose-400 hover:bg-[#222222] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
