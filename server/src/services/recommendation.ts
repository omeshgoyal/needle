import { Album, DiscoveryRequest, DiscoveryResult, Genre, Mood } from '../types';
import { store } from '../data/store';

// Mood affinity matrix: Defines how well moods synergize with various genres
const MOOD_GENRE_AFFINITY: Record<Mood, Record<Genre, number>> = {
  Dreamy: {
    Ambient: 0.95,
    'Indie Rock': 0.85,
    'Lo-fi': 0.9,
    Alternative: 0.75,
    Folk: 0.8,
    Electronic: 0.7,
    Experimental: 0.65,
    Jazz: 0.6
  },
  Energetic: {
    Electronic: 0.95,
    'Indie Rock': 0.9,
    Alternative: 0.85,
    Jazz: 0.7,
    Experimental: 0.65,
    Folk: 0.5,
    'Lo-fi': 0.4,
    Ambient: 0.2
  },
  Calm: {
    Ambient: 0.98,
    Folk: 0.9,
    'Lo-fi': 0.88,
    Jazz: 0.82,
    Alternative: 0.5,
    Electronic: 0.45,
    'Indie Rock': 0.4,
    Experimental: 0.35
  },
  Melancholic: {
    Jazz: 0.95,
    Alternative: 0.9,
    Folk: 0.88,
    'Lo-fi': 0.82,
    Ambient: 0.8,
    'Indie Rock': 0.75,
    Experimental: 0.65,
    Electronic: 0.5
  },
  Focused: {
    'Lo-fi': 0.95,
    Electronic: 0.9,
    Ambient: 0.85,
    Jazz: 0.8,
    Experimental: 0.7,
    'Indie Rock': 0.45,
    Alternative: 0.4,
    Folk: 0.45
  },
  Atmospheric: {
    Ambient: 0.98,
    Experimental: 0.92,
    Electronic: 0.88,
    Alternative: 0.8,
    Jazz: 0.75,
    Folk: 0.7,
    'Lo-fi': 0.65,
    'Indie Rock': 0.6
  }
};

/**
 * Deterministic recommendation engine
 * Calculates a match score (0-100) based on:
 * 1. Direct mood matching (40 pts)
 * 2. Genre matching & affinity (35 pts)
 * 3. Tempo & text keyword synergy (15 pts)
 * 4. Popularity / discovery balance (10 pts)
 */
export function rankAlbumsForDiscovery(
  albums: Album[],
  request: DiscoveryRequest
): DiscoveryResult[] {
  const targetMood = request.mood;
  const targetGenre = request.genre;
  const excludedIds = new Set(request.excludedAlbumIds || []);

  const scored = albums
    .filter((album) => !excludedIds.has(album.id))
    .map((album) => {
      let score = 0;
      const matchReasons: string[] = [];
      const highlights: string[] = [];

      // 1. Mood score (max 40)
      if (targetMood) {
        if (album.moods.includes(targetMood)) {
          score += 40;
          matchReasons.push(`Shares primary mood "${targetMood}"`);
          highlights.push(`Vibe: ${targetMood}`);
        } else {
          // Check for complementary moods
          score += 15;
        }
      } else {
        score += 25; // neutral mood score
      }

      // 2. Genre score (max 35)
      if (targetGenre) {
        if (album.genre === targetGenre) {
          score += 35;
          matchReasons.push(`Exact genre match: ${targetGenre}`);
          highlights.push(targetGenre);
        } else if (album.secondaryGenres.includes(targetGenre)) {
          score += 25;
          matchReasons.push(`Features ${targetGenre} stylistic elements`);
          highlights.push(targetGenre);
        } else if (targetMood) {
          const affinity = MOOD_GENRE_AFFINITY[targetMood]?.[album.genre] || 0.5;
          score += Math.round(affinity * 25);
          if (affinity >= 0.8) {
            matchReasons.push(`Naturally aligns with ${album.genre} sonic qualities`);
          }
        }
      } else if (targetMood) {
        const affinity = MOOD_GENRE_AFFINITY[targetMood]?.[album.genre] || 0.5;
        score += Math.round(affinity * 30);
        if (affinity >= 0.85) {
          matchReasons.push(`Classic ${targetMood} aesthetic in ${album.genre}`);
          highlights.push(`${album.genre} Soundscape`);
        }
      } else {
        score += 25;
      }

      // 3. Tempo / Prompt synergy (max 15)
      if (request.tempoPreference) {
        if (request.tempoPreference === 'slow' && (album.genre === 'Ambient' || album.genre === 'Lo-fi' || album.genre === 'Folk')) {
          score += 15;
          matchReasons.push('Gentle, unhurried pacing');
          highlights.push('Slow Tempo');
        } else if (request.tempoPreference === 'fast' && (album.genre === 'Electronic' || album.genre === 'Indie Rock')) {
          score += 15;
          matchReasons.push('Driving dynamic tempo');
          highlights.push('High Energy');
        } else {
          score += 8;
        }
      } else {
        score += 10;
      }

      // 4. Quality & Editorial endorsement (max 10)
      if (album.featured) {
        score += 10;
        matchReasons.push('Staff Pick Curated Masterpiece');
        highlights.push('Staff Pick');
      } else {
        score += 6;
      }

      // Add album unique tag highlights
      if (album.tags && album.tags.length > 0) {
        highlights.push(...album.tags.slice(0, 2).map((t) => `#${t}`));
      }

      // Determine recommended track (e.g. track 1 or popular track)
      const recommendedTrack = album.tracks[0];

      // Formulate editorial explanation
      const explanation = generateEditorialExplanation(album, targetMood, targetGenre, matchReasons);

      // Clamp score to 100 max
      const finalScore = Math.min(99, Math.max(50, score));

      return {
        album,
        matchScore: finalScore,
        explanation,
        highlights: Array.from(new Set(highlights)).slice(0, 4),
        recommendedTrack
      };
    });

  // Sort descending by score, deterministic tie-breaking by album id
  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    return a.album.id.localeCompare(b.album.id);
  });

  return scored;
}

function generateEditorialExplanation(
  album: Album,
  mood?: Mood,
  genre?: Genre,
  reasons: string[] = []
): string {
  const artist = album.artistName;
  const title = album.title;
  const moodText = mood ? `seeking a ${mood.toLowerCase()} experience` : 'exploring independent sound';
  const genreText = genre ? `in the realm of ${genre}` : `across ${album.genre.toLowerCase()}`;

  return `Recommended for listeners ${moodText} ${genreText}. "${title}" by ${artist} pairs ${album.description.toLowerCase()} Key highlights include ${album.editorialNote}`;
}

export function getDiscoveryRecommendations(request: DiscoveryRequest): DiscoveryResult[] {
  const allAlbums = store.getAlbums();
  return rankAlbumsForDiscovery(allAlbums, request);
}
