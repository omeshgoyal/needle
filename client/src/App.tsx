import React, { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlayerProvider } from './context/PlayerContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { AlbumDetailModal } from './components/AlbumDetailModal';
import { MoodEngineView } from './components/MoodEngineView';
import { WishlistView } from './components/WishlistView';
import { CollectionView } from './components/CollectionView';
import { CheckoutModal } from './components/CheckoutModal';
import { GlobalPlayerBar } from './components/GlobalPlayerBar';
import { Toast } from './components/Toast';
import { NeedleLogo } from './design/Logo';
import { DiscoverPage } from './pages/DiscoverPage';
import { AlbumPage } from './pages/AlbumPage';
import { ArtistPage } from './pages/ArtistPage';
import { GenrePage } from './pages/GenrePage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { ArtistDashboardPage } from './pages/ArtistDashboardPage';
import { ArtistApplicationPage } from './pages/ArtistApplicationPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { PlaylistsPage } from './pages/PlaylistsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { MessagesPage } from './pages/MessagesPage';
import { FeedPage } from './pages/FeedPage';

const PlayerWithAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessToken } = useAuth();
  return <PlayerProvider getAccessToken={() => accessToken}>{children}</PlayerProvider>;
};

const NotFoundView: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center py-12">
    <div className="max-w-md w-full bg-[#181818] border border-[#2A2A2A] rounded-2xl p-8 sm:p-10 text-center space-y-5 shadow-2xl">
      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#F28C45]">
        404 • Side B Missing
      </p>
      <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
        Page Not Found
      </h1>
      <p className="text-xs text-[#A5A5A5] leading-relaxed">
        The release, artist shelf, or route you are looking for could not be found in the Needle catalogue.
      </p>
      <div className="pt-1">
        <Link
          to="/"
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#F28C45] text-black font-semibold text-xs hover:bg-[#ff9d5c] transition-colors shadow-md"
        >
          Back to Discover
        </Link>
      </div>
    </div>
  </div>
);

const FOOTER_LINKS: Array<{ to: string; label: string }> = [
  { to: '/', label: 'Discover' },
  { to: '/mood-discovery', label: 'Mood Discovery' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/collection', label: 'Collection' },
  { to: '/cart', label: 'Cart' },
  { to: '/profile', label: 'Profile' },
];

const MainContent: React.FC = () => {
  const { selectedAlbum, closeAlbumDetail } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col pb-32">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <Routes>
          <Route path="/" element={<DiscoverPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/mood-discovery" element={<MoodEngineView />} />
          <Route path="/mood" element={<MoodEngineView />} />
          <Route path="/album/:id" element={<AlbumPage />} />
          <Route path="/artist/:id" element={<ArtistPage />} />
          <Route path="/genre/:slug" element={<GenrePage />} />
          <Route path="/wishlist" element={<WishlistView />} />
          <Route path="/collection" element={<CollectionView />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/u/:username" element={<PublicProfilePage />} />
          <Route path="/dashboard" element={<ArtistDashboardPage />} />
          <Route path="/apply" element={<ArtistApplicationPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/playlists" element={<PlaylistsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="*" element={<NotFoundView />} />
        </Routes>
      </main>

      {/* Editorial Footer */}
      <footer className="mt-20 border-t border-[#222222] bg-[#0E0E0E] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2.5 max-w-md">
            <Link to="/" className="inline-block">
              <NeedleLogo size="sm" showSubtitle={true} />
            </Link>
            <p className="text-xs text-[#A5A5A5] leading-relaxed">
              Needle is a direct-to-fan independent music marketplace featuring curated releases, lossless previews, and fair artist patronage.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-xs font-medium text-[#A5A5A5] hover:text-[#F28C45] transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[#1C1C1C] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] font-mono text-[#6B6B6B]">
          <p>
            © 2026 Needle. Independent music marketplace &amp; discovery platform. Audio previews are royalty-free / synthesized; all checkout transactions are simulated.
          </p>
          <p className="text-[#555555] shrink-0">Direct-to-Fan Editorial Edition</p>
        </div>
      </footer>

      {/* Global Modals & Player Bar */}
      <AlbumDetailModal album={selectedAlbum} onClose={closeAlbumDetail} />
      <CheckoutModal />
      <GlobalPlayerBar />
      <Toast />
    </div>
  );
};

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Needle ErrorBoundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-[#1C1C1C] border border-[#333333] rounded-2xl p-8 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-[#2A1D15] text-[#F28C45] flex items-center justify-center mx-auto text-xl font-bold">
              !
            </div>
            <h2 className="font-serif text-2xl text-[#F5F1EA]">Needle Experience Recovery</h2>
            <p className="text-xs text-[#A5A5A5] leading-relaxed">
              {this.state.error?.message || 'A temporary visual render issue occurred.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-2.5 rounded-full bg-[#F28C45] text-black font-semibold text-xs hover:bg-[#ff9d5c] transition-colors shadow-md"
            >
              Refresh Needle
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <StoreProvider>
            <PlayerWithAuth>
              <MainContent />
            </PlayerWithAuth>
          </StoreProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
