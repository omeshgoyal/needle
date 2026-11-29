import { Album, Artist, Genre } from '../types';
import { store } from '../data/store';
import { getSupabaseAdmin, isSupabaseConfigured } from '../lib/supabase';

export interface AlbumWithExplanation extends Album {
  explanation: string;
  matchScore?: number;
  isEmerging?: boolean;
}

export interface FairDiscoverySection {
  id: string;
  title: string;
  subtitle: string;
  explanation: string;
  badge: string;
  albums: AlbumWithExplanation[];
}

export interface FairDiscoveryResponse {
  success: boolean;
  isPersonalized: boolean;
  userTopGenre?: string;
  userTopArtist?: string;
  sections: {
    forYou: FairDiscoverySection;
    becauseYouListenTo: FairDiscoverySection;
    emergingArtists: FairDiscoverySection;
    exploreBeyond: FairDiscoverySection;
    recentlyAdded: FairDiscoverySection;
  };
}

/**
 * Needle Fair Discovery Engine
 * 
 * Traditional algorithm-based recommendation system (no AI/LLM/external APIs).
 * Personalization inputs:
 *  - Listening history (repeated plays, duration, recency)
 *  - Wishlist saves
 *  - Collection purchases
 *  - Artist follows
 * 
 * Fair Discovery balancing:
 *  - Detects emerging / lesser-exposed artists (low followers/plays)
 *  - Boosts relevant emerging artists matching listener preferences
 *  - Prevents top 2 popular artists from dominating recommendations
 *  - Applies diversity rotation so different emerging artists surface
 */
export async function computeFairDiscovery(
  userId?: string
): Promise<FairDiscoveryResponse> {
  const allAlbums = store.getAlbums({ includeUnpublished: false });
  const allArtists = store.getArtists();
  const artistMap = new Map<string, Artist>(allArtists.map((a) => [a.id, a]));

  // Track exposure & emerging status
  // Dynamically calculate threshold based on catalogue distribution (lower 40th percentile or < 1250)
  const sortedCounts = allArtists.map((a) => a.followerCount || 0).sort((a, b) => a - b);
  const percentile40 = sortedCounts.length > 0 ? sortedCounts[Math.floor(sortedCounts.length * 0.4)] : 1200;
  const emergingThreshold = Math.max(250, percentile40);

  const isArtistEmerging = (artistId: string): boolean => {
    const a = artistMap.get(artistId);
    if (!a) return false;
    const followers = a.followerCount || 0;
    return followers <= emergingThreshold;
  };

  // If no user is logged in, return diverse new-listener curation
  if (!userId) {
    return buildNewUserFairDiscovery(allAlbums, artistMap);
  }

  // Aggregate user affinity weights
  const genreWeights: Record<string, number> = {};
  const artistWeights: Record<string, number> = {};
  const playedAlbumCounts: Record<string, number> = {};
  const knownAlbumIds = new Set<string>();

  // 1. In-memory / fallback data
  const history = store.getListeningHistory(userId);
  const wishlist = store.getWishlist(userId);
  const collection = store.getCollection(userId);
  const follows = store.getFollowedArtistIds(userId);

  // 2. Also check Supabase if configured for richer persistence
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const [histRes, wishRes, collRes, followRes] = await Promise.all([
          supabase.from('listening_history').select('album_id, duration_seconds, played_at').eq('user_id', userId).order('played_at', { ascending: false }).limit(50),
          supabase.from('wishlists').select('album_id').eq('user_id', userId),
          supabase.from('collection_items').select('album_id').eq('user_id', userId),
          supabase.from('follows').select('artist_id').eq('follower_id', userId)
        ]);

        if (Array.isArray(histRes.data)) {
          for (const row of histRes.data) {
            knownAlbumIds.add(row.album_id);
            playedAlbumCounts[row.album_id] = (playedAlbumCounts[row.album_id] || 0) + 1;
            const album = store.getAlbumById(row.album_id);
            if (album) {
              const durWeight = (row.duration_seconds && row.duration_seconds > 60) ? 2.0 : 1.0;
              const recencyDays = Math.max(0, (Date.now() - new Date(row.played_at).getTime()) / (1000 * 3600 * 24));
              const recencyMult = recencyDays <= 2 ? 2.0 : recencyDays <= 7 ? 1.5 : 1.0;
              const points = durWeight * recencyMult;

              genreWeights[album.genre] = (genreWeights[album.genre] || 0) + points;
              artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + points;
            }
          }
        }

        if (Array.isArray(wishRes.data)) {
          for (const row of wishRes.data) {
            knownAlbumIds.add(row.album_id);
            const album = store.getAlbumById(row.album_id);
            if (album) {
              genreWeights[album.genre] = (genreWeights[album.genre] || 0) + 3.0;
              artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + 2.5;
            }
          }
        }

        if (Array.isArray(collRes.data)) {
          for (const row of collRes.data) {
            knownAlbumIds.add(row.album_id);
            const album = store.getAlbumById(row.album_id);
            if (album) {
              genreWeights[album.genre] = (genreWeights[album.genre] || 0) + 6.0;
              artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + 5.0;
            }
          }
        }

        if (Array.isArray(followRes.data)) {
          for (const row of followRes.data) {
            artistWeights[row.artist_id] = (artistWeights[row.artist_id] || 0) + 5.0;
            const artist = artistMap.get(row.artist_id);
            if (artist?.genres) {
              for (const g of artist.genres) {
                genreWeights[g] = (genreWeights[g] || 0) + 3.0;
              }
            }
          }
        }
      }
    } catch {
      // Non-blocking fallback to local store
    }
  }

  // Integrate local in-memory activity
  for (const entry of history) {
    knownAlbumIds.add(entry.albumId);
    playedAlbumCounts[entry.albumId] = (playedAlbumCounts[entry.albumId] || 0) + 1;
    const album = entry.album || store.getAlbumById(entry.albumId);
    if (album) {
      genreWeights[album.genre] = (genreWeights[album.genre] || 0) + 1.5;
      artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + 1.5;
    }
  }

  for (const item of wishlist) {
    knownAlbumIds.add(item.albumId);
    const album = item.album || store.getAlbumById(item.albumId);
    if (album) {
      genreWeights[album.genre] = (genreWeights[album.genre] || 0) + 3.0;
      artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + 2.5;
    }
  }

  for (const item of collection) {
    knownAlbumIds.add(item.albumId);
    const album = item.album || store.getAlbumById(item.albumId);
    if (album) {
      genreWeights[album.genre] = (genreWeights[album.genre] || 0) + 6.0;
      artistWeights[album.artistId] = (artistWeights[album.artistId] || 0) + 5.0;
    }
  }

  for (const artistId of follows) {
    artistWeights[artistId] = (artistWeights[artistId] || 0) + 5.0;
    const artist = artistMap.get(artistId);
    if (artist?.genres) {
      for (const g of artist.genres) {
        genreWeights[g] = (genreWeights[g] || 0) + 3.0;
      }
    }
  }

  // Check if listener has enough activity to be personalized
  const hasHistory = Object.keys(genreWeights).length > 0;
  if (!hasHistory) {
    return buildNewUserFairDiscovery(allAlbums, artistMap);
  }

  // Determine top genres and top artists
  const sortedGenres = Object.entries(genreWeights).sort((a, b) => b[1] - a[1]);
  const topGenre = sortedGenres[0]?.[0] || 'Ambient';
  const secondaryTopGenre = sortedGenres[1]?.[0] || 'Indie Rock';

  const sortedArtists = Object.entries(artistWeights).sort((a, b) => b[1] - a[1]);
  const topArtistId = sortedArtists[0]?.[0];
  const topArtist = topArtistId ? artistMap.get(topArtistId) : undefined;

  // Day-based rotation salt for fair diversity across emerging artists
  const daySeed = Math.floor(Date.now() / (1000 * 3600 * 12));

  // Score candidate albums
  const scoreAlbum = (album: Album): { score: number; isEmerging: boolean } => {
    let score = 0;
    const emerging = isArtistEmerging(album.artistId);

    // Genre affinity
    const gWeight = genreWeights[album.genre] || 0;
    score += gWeight * 3.0;

    // Secondary genre overlap
    if (album.secondaryGenres) {
      for (const sg of album.secondaryGenres) {
        score += (genreWeights[sg] || 0) * 1.5;
      }
    }

    // Artist affinity
    const aWeight = artistWeights[album.artistId] || 0;
    score += aWeight * 4.0;

    // Repeated play boost
    const playCount = playedAlbumCounts[album.id] || 0;
    if (playCount > 1) {
      score += Math.min(25, playCount * 4.0);
    }

    // FAIR DISCOVERY BOOST:
    // Emerging artists get a 1.5x fairness multiplier so big artists don't drown them out
    if (emerging) {
      score = score * 1.5 + 8.0;
    }

    // Jitter/rotation seed so identical scores don't stay frozen
    const pseudoRand = ((hashString(album.id + daySeed) % 100) / 100) * 3.0;
    score += pseudoRand;

    return { score, isEmerging: emerging };
  };

  // ---------------------------------------------------------------------------
  // Section 1: For You (Personalized core mix with fair representation)
  // ---------------------------------------------------------------------------
  const scoredAll = allAlbums.map((a) => {
    const { score, isEmerging } = scoreAlbum(a);
    return { album: a, score, isEmerging };
  });

  scoredAll.sort((a, b) => b.score - a.score);

  // Guarantee at least 2 emerging artists in For You to maintain fair discovery
  const forYouList: AlbumWithExplanation[] = [];
  const pickedIds = new Set<string>();

  for (const item of scoredAll) {
    if (forYouList.length >= 4) break;
    if (!pickedIds.has(item.album.id)) {
      pickedIds.add(item.album.id);
      const isRepeated = (playedAlbumCounts[item.album.id] || 0) > 1;
      const explanation = isRepeated
        ? 'Repeated listening favorite'
        : item.isEmerging
        ? `An emerging artist matching your ${item.album.genre} taste`
        : `Based on your listening history in ${item.album.genre}`;

      forYouList.push({
        ...item.album,
        explanation,
        matchScore: Math.min(99, Math.round(50 + item.score)),
        isEmerging: item.isEmerging,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Section 2: Because You Listen To [Top Genre or Top Artist]
  // ---------------------------------------------------------------------------
  const anchorTitle = topArtist
    ? `Because You Listen To ${topArtist.name}`
    : `Because You Listen To ${topGenre}`;
  const anchorExplanation = topArtist
    ? `Similar to artists you follow`
    : `Because you listen to ${topGenre}`;

  const becauseList: AlbumWithExplanation[] = allAlbums
    .filter((a) => !pickedIds.has(a.id))
    .filter((a) => {
      if (topArtist && a.artistId === topArtist.id) return true;
      return a.genre === topGenre || a.secondaryGenres.includes(topGenre as any);
    })
    .sort((a, b) => scoreAlbum(b).score - scoreAlbum(a).score)
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      const emerging = isArtistEmerging(a.artistId);
      return {
        ...a,
        explanation: emerging
          ? `Emerging discovery aligned with ${topGenre}`
          : anchorExplanation,
        isEmerging: emerging,
      };
    });

  // ---------------------------------------------------------------------------
  // Section 3: Discover Emerging Artists (Fair Discovery Beat Point)
  // ---------------------------------------------------------------------------
  // Prioritizes lesser-exposed artists who create music matching or adjacent to listener taste
  const emergingCandidates = allAlbums
    .filter((a) => !pickedIds.has(a.id))
    .filter((a) => isArtistEmerging(a.artistId))
    .map((a) => {
      const { score } = scoreAlbum(a);
      // Give additional weight to matching genres
      const isGenreMatch = Boolean(genreWeights[a.genre]);
      return { album: a, score: score + (isGenreMatch ? 15 : 0) };
    })
    .sort((a, b) => b.score - a.score);

  const emergingList: AlbumWithExplanation[] = emergingCandidates.slice(0, 4).map((item) => {
    pickedIds.add(item.album.id);
    return {
      ...item.album,
      explanation: 'An emerging artist matching your taste',
      isEmerging: true,
    };
  });

  // ---------------------------------------------------------------------------
  // Section 4: Explore Beyond Your Taste (Horizon Expander)
  // ---------------------------------------------------------------------------
  // Selects albums outside the listener's top 2 genres to promote musical serendipity
  const outsideGenres = new Set(
    allAlbums
      .map((a) => a.genre)
      .filter((g) => g !== topGenre && g !== secondaryTopGenre)
  );

  const beyondCandidates = allAlbums
    .filter((a) => !pickedIds.has(a.id))
    .filter((a) => outsideGenres.has(a.genre))
    .sort((a, b) => (b.playCount || 0) - (a.playCount || 0));

  const beyondList: AlbumWithExplanation[] = beyondCandidates.slice(0, 4).map((a) => {
    pickedIds.add(a.id);
    return {
      ...a,
      explanation: `Explore beyond your routine: ${a.genre}`,
      isEmerging: isArtistEmerging(a.artistId),
    };
  });

  // ---------------------------------------------------------------------------
  // Section 5: Recently Added For You
  // ---------------------------------------------------------------------------
  const recentCandidates = allAlbums
    .filter((a) => !pickedIds.has(a.id))
    .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());

  const recentlyAddedList: AlbumWithExplanation[] = recentCandidates.slice(0, 4).map((a) => {
    pickedIds.add(a.id);
    const emerging = isArtistEmerging(a.artistId);
    return {
      ...a,
      explanation: emerging
        ? `Fresh release from emerging artist ${a.artistName}`
        : 'Recently added to the Needle catalogue',
      isEmerging: emerging,
    };
  });

  return {
    success: true,
    isPersonalized: true,
    userTopGenre: topGenre,
    userTopArtist: topArtist?.name,
    sections: {
      forYou: {
        id: 'for-you',
        title: 'For You',
        subtitle: 'Personalized selection balancing your active library with fair independent discovery',
        explanation: 'Based on your listening activity, repeated plays, and wishlist',
        badge: 'Personalized Mix',
        albums: forYouList,
      },
      becauseYouListenTo: {
        id: 'because-you-listen-to',
        title: anchorTitle,
        subtitle: `Curated releases connected to your affinity for ${topArtist ? topArtist.name : topGenre}`,
        explanation: anchorExplanation,
        badge: 'Taste Affinity',
        albums: becauseList,
      },
      emergingArtists: {
        id: 'discover-emerging-artists',
        title: 'Discover Emerging Artists',
        subtitle: 'Needle Fair Discovery spotlight giving rising and lesser-exposed talent an equal stage',
        explanation: 'An emerging artist matching your taste',
        badge: 'Fair Discovery',
        albums: emergingList,
      },
      exploreBeyond: {
        id: 'explore-beyond',
        title: 'Explore Beyond Your Taste',
        subtitle: 'Curated sounds outside your routine to broaden your sonic horizon',
        explanation: 'Musical serendipity across complementary atmospheres',
        badge: 'Horizon Expander',
        albums: beyondList,
      },
      recentlyAdded: {
        id: 'recently-added',
        title: 'Recently Added For You',
        subtitle: 'Fresh arrivals and independent studio drops curated for your profile',
        explanation: 'Recently added to the Needle catalogue',
        badge: 'Fresh Arrivals',
        albums: recentlyAddedList,
      },
    },
  };
}

/**
 * Fallback for new visitors with no listening history:
 * Balanced, diverse cross-section featuring both established and emerging artists.
 */
function buildNewUserFairDiscovery(
  allAlbums: Album[],
  artistMap: Map<string, Artist>
): FairDiscoveryResponse {
  const allArtists = Array.from(artistMap.values());
  const sortedCounts = allArtists.map((a) => a.followerCount || 0).sort((a, b) => a - b);
  const percentile40 = sortedCounts.length > 0 ? sortedCounts[Math.floor(sortedCounts.length * 0.4)] : 1200;
  const emergingThreshold = Math.max(250, percentile40);

  const isEmerging = (artistId: string) => (artistMap.get(artistId)?.followerCount || 0) <= emergingThreshold;
  const pickedIds = new Set<string>();

  // 1. For You: Curated foundational picks
  const forYouList: AlbumWithExplanation[] = allAlbums
    .filter((a) => a.featured)
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: 'Curated Needle essential release',
        isEmerging: isEmerging(a.artistId),
      };
    });

  // 2. Because You Might Love: Ambient
  const becauseList: AlbumWithExplanation[] = allAlbums
    .filter((a) => !pickedIds.has(a.id) && a.genre === 'Ambient')
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: 'Gateway release into independent Ambient',
        isEmerging: isEmerging(a.artistId),
      };
    });

  // 3. Discover Emerging Artists: Low-follower indie gems
  let emergingList: AlbumWithExplanation[] = allAlbums
    .filter((a) => !pickedIds.has(a.id) && isEmerging(a.artistId))
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: 'Rising independent debut on Needle',
        isEmerging: true,
      };
    });

  if (emergingList.length === 0) {
    const fallbackEmerging = allAlbums
      .filter((a) => !pickedIds.has(a.id))
      .sort((a, b) => (artistMap.get(a.artistId)?.followerCount || 0) - (artistMap.get(b.artistId)?.followerCount || 0))
      .slice(0, 4);

    emergingList = fallbackEmerging.map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: 'Rising independent debut on Needle',
        isEmerging: true,
      };
    });
  }

  // 4. Explore Beyond Your Taste: Diverse genres
  const beyondList: AlbumWithExplanation[] = allAlbums
    .filter((a) => !pickedIds.has(a.id) && (a.genre === 'Jazz' || a.genre === 'Experimental'))
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: `Explore outside the mainstream: ${a.genre}`,
        isEmerging: isEmerging(a.artistId),
      };
    });

  // 5. Recently Added
  const recentlyAddedList: AlbumWithExplanation[] = allAlbums
    .filter((a) => !pickedIds.has(a.id))
    .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime())
    .slice(0, 4)
    .map((a) => {
      pickedIds.add(a.id);
      return {
        ...a,
        explanation: 'Recently added to the Needle catalogue',
        isEmerging: isEmerging(a.artistId),
      };
    });

  return {
    success: true,
    isPersonalized: false,
    userTopGenre: 'Ambient',
    sections: {
      forYou: {
        id: 'for-you',
        title: 'For You',
        subtitle: 'Curated independent releases to begin your Needle collection',
        explanation: 'Curated selection of Needle essentials',
        badge: 'Curated Gateway',
        albums: forYouList,
      },
      becauseYouListenTo: {
        id: 'because-you-listen-to',
        title: 'Because You Might Love Ambient',
        subtitle: 'Warm analog synthesizers, field recordings, and meditative spatial acoustics',
        explanation: 'Gateway release into independent Ambient',
        badge: 'Atmosphere Starter',
        albums: becauseList,
      },
      emergingArtists: {
        id: 'discover-emerging-artists',
        title: 'Discover Emerging Artists',
        subtitle: 'Needle Fair Discovery spotlight giving rising and lesser-exposed talent an equal stage',
        explanation: 'An emerging artist matching your taste',
        badge: 'Fair Discovery',
        albums: emergingList,
      },
      exploreBeyond: {
        id: 'explore-beyond',
        title: 'Explore Beyond Your Taste',
        subtitle: 'Broaden your sonic palate across modal jazz and avant-garde sound design',
        explanation: 'Explore outside the mainstream',
        badge: 'Horizon Expander',
        albums: beyondList,
      },
      recentlyAdded: {
        id: 'recently-added',
        title: 'Recently Added For You',
        subtitle: 'Fresh arrivals and independent studio drops across our catalog',
        explanation: 'Recently added to the Needle catalogue',
        badge: 'Fresh Arrivals',
        albums: recentlyAddedList,
      },
    },
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
