import React from 'react';
import { PlayerProvider } from './context/PlayerContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { FilterBar } from './components/FilterBar';
import { AlbumGrid } from './components/AlbumGrid';
import { AlbumDetailModal } from './components/AlbumDetailModal';
import { MoodEngineView } from './components/MoodEngineView';
import { WishlistView } from './components/WishlistView';
import { CollectionView } from './components/CollectionView';
import { CheckoutModal } from './components/CheckoutModal';
import { GlobalPlayerBar } from './components/GlobalPlayerBar';
import { Toast } from './components/Toast';
import { NeedleLogo } from './design/Logo';

const MainContent: React.FC = () => {
  const {
    activeTab,
    albums,
    selectedAlbum,
    closeAlbumDetail,
    searchQuery,
    selectedGenre,
    selectedMood,
  } = useStore();

  const isFiltering = searchQuery.length > 0 || selectedGenre !== 'All' || selectedMood !== null;

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col pb-32">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* VIEW 1: Discover */}
        {activeTab === 'discover' && (
          <div className="space-y-6">
            {!isFiltering && <HeroBanner />}
            <FilterBar />
            <AlbumGrid
              albums={albums}
              title={isFiltering ? 'Search & Filter Results' : 'Curated Independent Releases'}
              subtitle={
                isFiltering
                  ? `Showing matches for ${selectedGenre !== 'All' ? selectedGenre : ''} ${
                      selectedMood ? `(${selectedMood} mood)` : ''
                    } ${searchQuery ? `"${searchQuery}"` : ''}`
                  : 'Deep cuts, vinyl editions, and tape recordings from worldwide artists'
              }
            />
          </div>
        )}

        {/* VIEW 2: The ONE Beat Point - Mood Discovery Engine */}
        {activeTab === 'mood-engine' && <MoodEngineView />}

        {/* VIEW 3: Wishlist */}
        {activeTab === 'wishlist' && <WishlistView />}

        {/* VIEW 4: Collection */}
        {activeTab === 'collection' && <CollectionView />}
      </main>

      {/* Editorial Footer */}
      <footer className="mt-20 border-t border-[#222222] bg-[#0E0E0E] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2 max-w-md">
            <NeedleLogo size="sm" showSubtitle={true} />
            <p className="text-xs text-[#A5A5A5] leading-relaxed">
              Needle is a direct-to-fan independent music platform. Featuring mood-based sonic discovery, lossless streaming, and fair direct artist patronage.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 text-xs font-mono text-[#6B6B6B]">
            <div>
              <span className="text-[#A5A5A5]">Engine:</span> ElevenLabs Rachel AI Voice + Render Workflows
            </div>
            <div>
              <span className="text-[#A5A5A5]">Theme:</span> Dark Editorial (#111111 / #F28C45)
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[#1C1C1C] flex flex-col sm:flex-row justify-between text-[11px] font-mono text-[#555555]">
          <p>© 2026 Needle Music Ltd. Demo Prototype for Hackathon. All audio is royalty-free / synthesized.</p>
          <p>No real financial transactions processed.</p>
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

export const App: React.FC = () => {
  return (
    <StoreProvider>
      <PlayerProvider>
        <MainContent />
      </PlayerProvider>
    </StoreProvider>
  );
};

export default App;
