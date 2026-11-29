import React from 'react';
import { ShoppingBag, Play, Download, Disc, Radio, FileAudio, CheckCircle, ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';

export const CollectionView: React.FC = () => {
  const { collection, openAlbumDetail, setActiveTab, showToast } = useStore();
  const { playTrack, currentTrack, isPlaying } = usePlayer();

  const totalSpent = collection.reduce((acc, item) => acc + (item.pricePaid || 0), 0);

  const handleDownload = (e: React.MouseEvent, title: string) => {
    e.stopPropagation();
    showToast(`Downloading Lossless 24-bit FLAC archive for "${title}" (Simulated)`, 'accent');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header with Stats */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-[#262626] pb-3 gap-2">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F1EA] flex items-center gap-2.5">
            <ShoppingBag className="w-6 h-6 text-emerald-400" />
            <span>My Collection</span>
          </h1>
          <p className="text-xs text-[#A5A5A5] mt-0.5">
            Your personal archive of owned physical pressings and digital lossless masters
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="px-2.5 py-1 rounded-md bg-[#222222] text-[#A5A5A5] border border-[#2E2E2E]">
            {collection.length} records owned
          </span>
          <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            ${totalSpent.toFixed(2)} direct artist support
          </span>
        </div>
      </div>

      {collection.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-[#161616] border border-[#262626] p-8 max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#222222] text-emerald-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">
              Your collection is empty
            </h3>
            <p className="text-xs text-[#A5A5A5]">
              Directly purchase vinyl, cassettes, or digital releases to unlock lossless streaming.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('discover')}
            className="px-5 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#E07B34] transition-colors"
          >
            Discover Music
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {collection.map((item) => {
            const album = item.album;
            if (!album) return null;

            const isThisPlaying = isPlaying && currentTrack && album.tracks.some(t => t.id === currentTrack.id);

            return (
              <div
                key={item.id}
                className="bg-[#181818] border border-[#262626] rounded-xl overflow-hidden flex flex-col justify-between group hover:border-[#383838] transition-all shadow-lg"
              >
                <div
                  onClick={() => openAlbumDetail(album)}
                  className="relative aspect-square w-full cursor-pointer overflow-hidden"
                >
                  <img
                    src={album.coverUrl}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  
                  {/* Format tag badge */}
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-mono text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    {item.format === 'vinyl' && <Disc className="w-3 h-3" />}
                    {item.format === 'cassette' && <Radio className="w-3 h-3" />}
                    {item.format === 'digital' && <FileAudio className="w-3 h-3" />}
                    <span className="uppercase">{item.format}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(album, album.tracks[0]);
                    }}
                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-black translate-x-0.2" />
                    </div>
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3
                      onClick={() => openAlbumDetail(album)}
                      className="font-serif text-base font-semibold text-[#F5F1EA] hover:text-[#F28C45] cursor-pointer truncate"
                    >
                      {album.title}
                    </h3>
                    <p className="text-xs text-[#A5A5A5] truncate">
                      {album.artistName}
                    </p>
                    <p className="text-[10px] font-mono text-[#6B6B6B] mt-1">
                      Purchased {new Date(item.purchasedAt).toLocaleDateString()} • Paid ${item.pricePaid?.toFixed(2)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#242424] flex items-center justify-between">
                    <button
                      onClick={() => playTrack(album, album.tracks[0])}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] text-xs font-mono text-[#F5F1EA] transition-colors"
                    >
                      <Play className="w-3 h-3 text-[#F28C45] fill-[#F28C45]" />
                      <span>Play FLAC</span>
                    </button>

                    <button
                      onClick={(e) => handleDownload(e, album.title)}
                      className="p-1.5 text-[#6B6B6B] hover:text-[#F5F1EA] transition-colors"
                      title="Download 24-bit Lossless Audio"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
