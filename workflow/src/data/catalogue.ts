import { Album } from '../types.js';

// Fallback seed catalogue of 16 distinct independent albums across 8 genres and 6 moods
const FALLBACK_ALBUMS: Album[] = [
  {
    id: 'album-resonance-in-grey',
    title: 'Resonance in Grey',
    artistId: 'artist-sora-drift',
    artistName: 'Sora & The Drift',
    coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-10-18',
    genre: 'Ambient',
    secondaryGenres: ['Electronic', 'Drone', 'Minimalism'],
    moods: ['Dreamy', 'Atmospheric', 'Calm'],
    description: 'A study in tape saturation, slow-blooming frequency sweeps, and nocturnal quietude.',
    editorialNote: 'An essential ambient work that commands quiet focus and late-night contemplation.',
    price: 9.0,
    cassettePrice: 14.0,
    vinylPrice: 28.0,
    featured: true,
    tags: ['ambient', 'tape loops', 'analog', 'modular', 'japan', 'drone'],
    playCount: 1420,
    favoriteCount: 312,
    tracks: [
      {
        id: 'track-rig-1',
        title: 'Tape Drift at 4AM',
        trackNumber: 1,
        duration: 384,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: 'track-rig-2',
        title: 'Shibuya Rainwater Reflections',
        trackNumber: 2,
        duration: 412,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: 'track-rig-3',
        title: 'Grey Harmonic Decay',
        trackNumber: 3,
        duration: 520,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      }
    ]
  },
  {
    id: 'album-tidal-memories',
    title: 'Tidal Memories',
    artistId: 'artist-karelian-woods',
    artistName: 'Karelian Woods',
    coverUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-09-02',
    genre: 'Ambient',
    secondaryGenres: ['Modern Classical', 'Field Recordings'],
    moods: ['Calm', 'Atmospheric', 'Melancholic'],
    description: 'Resonant acoustic cellos recorded inside disused sub-arctic grain silos.',
    editorialNote: 'Sparsely orchestrated cello and ocean squalls merge into deep, meditative stillness.',
    price: 8.5,
    cassettePrice: 13.0,
    vinylPrice: 26.0,
    tags: ['modern classical', 'cello', 'iceland', 'ambient', 'sub-arctic'],
    playCount: 980,
    favoriteCount: 204,
    tracks: [
      {
        id: 'track-tm-1',
        title: 'Shoreline Resonator',
        trackNumber: 1,
        duration: 340,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: 'track-tm-2',
        title: 'Black Sand Lows',
        trackNumber: 2,
        duration: 420,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      }
    ]
  },
  {
    id: 'album-glass-houses',
    title: 'Glass Houses & Silver Wire',
    artistId: 'artist-midnight-telegraph',
    artistName: 'The Midnight Telegraph',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-11-01',
    genre: 'Indie Rock',
    secondaryGenres: ['Post-Punk', 'Jangle Pop'],
    moods: ['Energetic', 'Melancholic'],
    description: 'Sharp guitars, urgent motorik drumming, and poetic observations on urban alienation.',
    editorialNote: 'One of the most thrilling indie releases this winter—infectious hooks meeting raw post-punk bite.',
    price: 10.0,
    cassettePrice: 15.0,
    vinylPrice: 30.0,
    featured: true,
    tags: ['post-punk', 'indie rock', 'bristol', 'jangle', 'bass-driven'],
    playCount: 2340,
    favoriteCount: 512,
    tracks: [
      {
        id: 'track-gh-1',
        title: 'Insomnia Transmission',
        trackNumber: 1,
        duration: 215,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: 'track-gh-2',
        title: 'Silver Wire Tightrope',
        trackNumber: 2,
        duration: 198,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },
  {
    id: 'album-neon-veranda',
    title: 'Neon Veranda',
    artistId: 'artist-velvet-horizon',
    artistName: 'Velvet Horizon',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-08-14',
    genre: 'Indie Rock',
    secondaryGenres: ['Dream Pop', 'Shoegaze'],
    moods: ['Dreamy', 'Energetic'],
    description: 'Sun-dappled dream-pop with shimmering choruses and warm analog delay pedals.',
    editorialNote: 'Effortlessly luminous guitar melodies that transport you to golden-hour coastal drives.',
    price: 9.5,
    cassettePrice: 14.0,
    vinylPrice: 28.0,
    tags: ['dream pop', 'shoegaze', 'melbourne', 'chorus guitar', 'summer'],
    playCount: 1890,
    favoriteCount: 420,
    tracks: [
      {
        id: 'track-nv-1',
        title: 'Sunburst Mirage',
        trackNumber: 1,
        duration: 230,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      }
    ]
  },
  {
    id: 'album-modular-sunsets',
    title: 'Modular Sunsets',
    artistId: 'artist-circuit-ghost',
    artistName: 'Circuit Ghost',
    coverUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-10-05',
    genre: 'Electronic',
    secondaryGenres: ['IDM', 'Downtempo', 'Braindance'],
    moods: ['Energetic', 'Focused', 'Atmospheric'],
    description: 'Polyrhythmic modular synthesis paired with crisp breaks and lush melodic arpeggios.',
    editorialNote: 'A tour de force of hardware sound design—complex, groovy, and profoundly expressive.',
    price: 10.0,
    cassettePrice: 16.0,
    vinylPrice: 32.0,
    featured: true,
    tags: ['idm', 'modular', 'berlin', 'hardware synth', 'polyrhythm'],
    playCount: 3100,
    favoriteCount: 680,
    tracks: [
      {
        id: 'track-ms-1',
        title: 'Patch Bay Sunset',
        trackNumber: 1,
        duration: 280,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },
  {
    id: 'album-subsurface-echoes',
    title: 'Subsurface Echoes',
    artistId: 'artist-nadir-unit',
    artistName: 'Nadir Unit',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-07-22',
    genre: 'Electronic',
    secondaryGenres: ['Dub Techno', 'Deep House'],
    moods: ['Atmospheric', 'Focused', 'Dreamy'],
    description: 'Sub-aquatic dub chords and tape delays over subterranean 909 kicks.',
    editorialNote: 'Hypnotic, deep-sea dub techno crafted for dedicated headphone listening sessions.',
    price: 8.0,
    cassettePrice: 12.0,
    vinylPrice: 25.0,
    tags: ['dub techno', 'sub-bass', 'deep electronic', 'echoes', 'detroit'],
    playCount: 1650,
    favoriteCount: 380,
    tracks: [
      {
        id: 'track-se-1',
        title: 'Benthos Resonance',
        trackNumber: 1,
        duration: 360,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      }
    ]
  },
  {
    id: 'album-blue-velvet-nocturne',
    title: 'Blue Velvet Nocturne',
    artistId: 'artist-solomon-trio',
    artistName: 'The Solomon Trio',
    coverUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-06-11',
    genre: 'Jazz',
    secondaryGenres: ['Noir Jazz', 'Modal Jazz'],
    moods: ['Melancholic', 'Calm', 'Atmospheric'],
    description: 'Muted trumpet, brushed upright snare, and rain-soaked modal piano chords.',
    editorialNote: 'Evokes the smoke and shadows of 3 AM city streets with timeless harmonic sophistication.',
    price: 11.0,
    cassettePrice: 16.0,
    vinylPrice: 34.0,
    tags: ['noir jazz', 'trumpet', 'rain', 'modal piano', 'new york'],
    playCount: 2150,
    favoriteCount: 490,
    tracks: [
      {
        id: 'track-bvn-1',
        title: 'Neon Through Blinds',
        trackNumber: 1,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },
  {
    id: 'album-monks-pendulum',
    title: "Monk's Pendulum",
    artistId: 'artist-astral-collective',
    artistName: 'Astral Sextet',
    coverUrl: 'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-05-19',
    genre: 'Jazz',
    secondaryGenres: ['Spiritual Jazz', 'Hard Bop'],
    moods: ['Focused', 'Energetic'],
    description: 'Dynamic brass polyphonies, modal explorations, and driving double bass counterpoints.',
    editorialNote: 'A thrilling modern nod to Strata-East and Blue Note classics, alive with swing.',
    price: 12.0,
    cassettePrice: 17.0,
    vinylPrice: 35.0,
    tags: ['spiritual jazz', 'brass', 'hard bop', 'acoustic', 'london'],
    playCount: 1470,
    favoriteCount: 310,
    tracks: [
      {
        id: 'track-mp-1',
        title: 'Centrifugal Swing',
        trackNumber: 1,
        duration: 275,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      }
    ]
  },
  {
    id: 'album-midnight-rain-cassette',
    title: 'Midnight Rain & Cassette Tape',
    artistId: 'artist-yuki-lofi',
    artistName: 'Yuki K.',
    coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-11-12',
    genre: 'Lo-fi',
    secondaryGenres: ['Chillhop', 'Beat Tape'],
    moods: ['Calm', 'Dreamy', 'Focused'],
    description: 'Vintage SP-404 chops, vinyl crackle, Fender Rhodes chords, and soothing storm field recordings.',
    editorialNote: 'Warm, comforting beats custom-made for late study sessions and quiet dawn reflection.',
    price: 7.0,
    cassettePrice: 12.0,
    vinylPrice: 24.0,
    featured: true,
    tags: ['lo-fi', 'chillhop', 'sp-404', 'rhodes', 'tokyo', 'rain'],
    playCount: 4890,
    favoriteCount: 1120,
    tracks: [
      {
        id: 'track-mr-1',
        title: 'Window Pane Droplets',
        trackNumber: 1,
        duration: 165,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },
  {
    id: 'album-coffee-and-static',
    title: 'Coffee & Static',
    artistId: 'artist-cassette-boy',
    artistName: 'Kip Miller',
    coverUrl: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-04-03',
    genre: 'Lo-fi',
    secondaryGenres: ['Acoustic Lo-Fi', 'Bedroom Pop'],
    moods: ['Melancholic', 'Focused', 'Calm'],
    description: 'Fret noise, warped cassette hiss, quiet acoustic picking, and low-key hip hop swing.',
    editorialNote: 'Intimate and unadorned bedroom recordings that celebrate imperfect warmth.',
    price: 6.5,
    cassettePrice: 11.0,
    vinylPrice: 22.0,
    tags: ['lo-fi', 'bedroom pop', 'tape hiss', 'acoustic guitar', 'portland'],
    playCount: 2210,
    favoriteCount: 460,
    tracks: [
      {
        id: 'track-cs-1',
        title: 'Morning Steam',
        trackNumber: 1,
        duration: 154,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      }
    ]
  },
  {
    id: 'album-cathedrals-of-rust',
    title: 'Cathedrals of Rust',
    artistId: 'artist-iron-meridian',
    artistName: 'Iron Meridian',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-03-15',
    genre: 'Alternative',
    secondaryGenres: ['Goth Rock', 'Industrial', 'Darkwave'],
    moods: ['Melancholic', 'Atmospheric', 'Energetic'],
    description: 'Cavernous basslines, baritone vocals, and distorted drum machines echoing through industrial ruins.',
    editorialNote: 'Dark, brooding, and magnetically atmospheric gothic alternative.',
    price: 9.0,
    cassettePrice: 14.0,
    vinylPrice: 28.0,
    tags: ['darkwave', 'goth rock', 'industrial', 'baritone', 'leipzig'],
    playCount: 1980,
    favoriteCount: 410,
    tracks: [
      {
        id: 'track-cor-1',
        title: 'Smokestack Monolith',
        trackNumber: 1,
        duration: 250,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },
  {
    id: 'album-static-and-wildflowers',
    title: 'Static & Wildflowers',
    artistId: 'artist-claire-vane',
    artistName: 'Claire Vane',
    coverUrl: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-08-30',
    genre: 'Alternative',
    secondaryGenres: ['Art Pop', 'Indie Folk'],
    moods: ['Dreamy', 'Melancholic'],
    description: 'Layered vocal harmonies, distorted autoharp, and tape collage poetry.',
    editorialNote: 'A gorgeous, fragile exploration of memory and transience, laced with subtle fuzz.',
    price: 8.5,
    cassettePrice: 13.0,
    vinylPrice: 27.0,
    tags: ['art pop', 'autoharp', 'vocal layers', 'indie folk', 'seattle'],
    playCount: 1540,
    favoriteCount: 340,
    tracks: [
      {
        id: 'track-saw-1',
        title: 'Petal in the Static',
        trackNumber: 1,
        duration: 220,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      }
    ]
  },
  {
    id: 'album-pine-needle-solitude',
    title: 'Pine Needle Solitude',
    artistId: 'artist-elias-thornton',
    artistName: 'Elias Thornton',
    coverUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-10-24',
    genre: 'Folk',
    secondaryGenres: ['Fingerstyle', 'American Primitivism'],
    moods: ['Calm', 'Melancholic', 'Atmospheric'],
    description: 'Steel-string acoustic guitar recorded in a timber cabin in the Blue Ridge Mountains.',
    editorialNote: 'Intricate fingerpicking that breathes with the wind and the wood of an Appalachian porch.',
    price: 8.0,
    cassettePrice: 12.0,
    vinylPrice: 26.0,
    tags: ['fingerstyle', 'american primitivism', 'appalachia', 'acoustic guitar', 'solitude'],
    playCount: 1320,
    favoriteCount: 295,
    tracks: [
      {
        id: 'track-pns-1',
        title: 'Ridge Line Hymn',
        trackNumber: 1,
        duration: 260,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      }
    ]
  },
  {
    id: 'album-lanterns-bitter-creek',
    title: 'Lanterns Over Bitter Creek',
    artistId: 'artist-willow-hollow',
    artistName: 'The Willow Hollow Ensemble',
    coverUrl: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-05-02',
    genre: 'Folk',
    secondaryGenres: ['Traditional Folk', 'Bluegrass'],
    moods: ['Dreamy', 'Calm'],
    description: 'Banjo, fiddle, harmonium, and communal choir harmonizing by the riverside.',
    editorialNote: 'Heartfelt storytelling steeped in deep mountain river traditions and gentle warmth.',
    price: 9.0,
    cassettePrice: 14.0,
    vinylPrice: 28.0,
    tags: ['banjo', 'harmonium', 'river folk', 'traditional', 'harmonies'],
    playCount: 1780,
    favoriteCount: 390,
    tracks: [
      {
        id: 'track-lbc-1',
        title: 'Creek Bed Lullaby',
        trackNumber: 1,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },
  {
    id: 'album-abandoned-satellite',
    title: 'Tape Loops for an Abandoned Satellite',
    artistId: 'artist-orbital-decay',
    artistName: 'Orbital Decay',
    coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-01-20',
    genre: 'Experimental',
    secondaryGenres: ['Musique Concrète', 'Microtonal'],
    moods: ['Atmospheric', 'Focused', 'Dreamy'],
    description: 'Decommissioned radio telemetry, tape hum, and sine wave drift capturing the silence of orbit.',
    editorialNote: 'An eerie, hypnotic masterpiece of kosmische and concrete sound design.',
    price: 9.5,
    cassettePrice: 15.0,
    vinylPrice: 30.0,
    featured: true,
    tags: ['tape loops', 'telemetry', 'space', 'microtonal', 'musique concrete'],
    playCount: 2600,
    favoriteCount: 570,
    tracks: [
      {
        id: 'track-as-1',
        title: 'Apogee Signal Loss',
        trackNumber: 1,
        duration: 390,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      }
    ]
  },
  {
    id: 'album-dissolving-frequency',
    title: 'Dissolving Frequency',
    artistId: 'artist-null-vector',
    artistName: 'Null Vector',
    coverUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=600&q=80',
    releaseDate: '2024-09-17',
    genre: 'Experimental',
    secondaryGenres: ['Noise', 'Glitch', 'Industrial'],
    moods: ['Energetic', 'Atmospheric', 'Melancholic'],
    description: 'Controlled digital feedback loops, granular synthesis outbursts, and tactile bass pulses.',
    editorialNote: 'Raw, visceral sonic topography that pushes acoustic boundaries to their expressive limit.',
    price: 8.0,
    cassettePrice: 13.0,
    vinylPrice: 26.0,
    tags: ['glitch', 'granular', 'feedback', 'noise', 'tactile bass'],
    playCount: 1410,
    favoriteCount: 280,
    tracks: [
      {
        id: 'track-df-1',
        title: 'Static Cascade',
        trackNumber: 1,
        duration: 290,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      }
    ]
  }
];

/**
 * Loads albums catalogue, attempting to load from server/src/data/albums.ts first,
 * and falling back gracefully to FALLBACK_ALBUMS.
 */
export async function loadCatalogue(): Promise<Album[]> {
  try {
    const serverModulePath = '../../server/src/data/albums.js';
    // Dynamic import to allow cross-directory loading without build failure
    const serverData: any = await import(/* @vite-ignore */ serverModulePath).catch(async () => {
      return await import(/* @vite-ignore */ '../../server/src/data/albums.ts' as any).catch(() => null);
    });

    if (serverData && Array.isArray(serverData.INITIAL_ALBUMS) && serverData.INITIAL_ALBUMS.length > 0) {
      return serverData.INITIAL_ALBUMS;
    }
  } catch (_err) {
    // Graceful fallback when running in isolated container or worker
  }

  return FALLBACK_ALBUMS;
}

export { FALLBACK_ALBUMS };
