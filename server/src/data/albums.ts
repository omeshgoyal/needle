import { Album, Artist } from '../types';

export const INITIAL_ARTISTS: Artist[] = [
  {
    id: 'artist-sora-drift',
    name: 'Sora & The Drift',
    bio: 'Sound designer and analog synth archivist based in Shibuya. Sculpting micro-tonal ambient spaces through weathered reel-to-reel tape decks and modular synthesis.',
    location: 'Tokyo, Japan',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-resonance-in-grey'],
    genres: ['Ambient', 'Electronic'],
    links: {
      bandcamp: 'https://soratdrift.bandcamp.com',
      website: 'https://soradrift.audio'
    }
  },
  {
    id: 'artist-karelian-woods',
    name: 'Karelian Woods',
    bio: 'Minimalist composer working with field recordings of sub-arctic tundra, treated acoustic cellos, and low-frequency resonant chambers.',
    location: 'Reykjavík, Iceland',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-tidal-memories'],
    genres: ['Ambient', 'Experimental'],
    links: {
      bandcamp: 'https://karelianwoods.bandcamp.com'
    }
  },
  {
    id: 'artist-midnight-telegraph',
    name: 'The Midnight Telegraph',
    bio: 'Post-punk four-piece blending angular basslines with jangle-pop sensibilities and poetic reflections on urban insomnia.',
    location: 'Bristol, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-glass-houses'],
    genres: ['Indie Rock', 'Alternative'],
    links: {
      bandcamp: 'https://midnighttelegraph.bandcamp.com'
    }
  },
  {
    id: 'artist-velvet-horizon',
    name: 'Velvet Horizon',
    bio: 'Sun-drenched dream pop collective driven by chorus-heavy Fender Jaguars, vintage drum machines, and harmonic dual vocals.',
    location: 'Melbourne, Australia',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-neon-veranda'],
    genres: ['Indie Rock', 'Lo-fi'],
    links: {
      bandcamp: 'https://velvethorizon.bandcamp.com'
    }
  },
  {
    id: 'artist-kuroshio-pulse',
    name: 'Kuroshio Pulse',
    bio: 'Hardware techno producer forging organic polyrhythmic grooves with Buchla modular arrays and live distortion pedals.',
    location: 'Berlin, Germany',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-modular-sunsets'],
    genres: ['Electronic', 'Experimental'],
    links: {
      bandcamp: 'https://kuroshiopulse.bandcamp.com'
    }
  },
  {
    id: 'artist-aura-decay',
    name: 'Aura Decay',
    bio: 'Electronic artist weaving deep ambient dubscapes, granular synthesis clouds, and sub-bass frequencies crafted for late-night listening.',
    location: 'Montréal, Canada',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-subsurface-echoes'],
    genres: ['Electronic', 'Ambient'],
    links: {
      bandcamp: 'https://auradecay.bandcamp.com'
    }
  },
  {
    id: 'artist-dusk-trio',
    name: 'Miles & The Dusk Trio',
    bio: 'Midnight jazz ensemble fusing smoky hard-bop improvisation with cinematic noir textures and brushed snare dynamics.',
    location: 'Chicago, IL',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-blue-velvet-nocturne'],
    genres: ['Jazz', 'Lo-fi'],
    links: {
      bandcamp: 'https://dusktrio.bandcamp.com'
    }
  },
  {
    id: 'artist-astral-quarter',
    name: 'Astral Quarter',
    bio: 'Contemporary spiritual jazz quartet exploring modal scales, upright bass ostinatos, and Rhodes electric piano improvisations.',
    location: 'London, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-monks-pendulum'],
    genres: ['Jazz', 'Experimental'],
    links: {
      bandcamp: 'https://astralquarter.bandcamp.com'
    }
  },
  {
    id: 'artist-nami-beats',
    name: 'Nami Beats',
    bio: 'Bedroom producer crafting dusty SP-404 grooves, vinyl crackle loops, and mellow jazz piano cuts recorded through cassette heads.',
    location: 'Kyoto, Japan',
    avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-midnight-rain-cassette'],
    genres: ['Lo-fi', 'Electronic'],
    links: {
      bandcamp: 'https://namibeats.bandcamp.com'
    }
  },
  {
    id: 'artist-subway-ghost',
    name: 'Subway Ghost',
    bio: 'Tape-loop explorer capturing morning commutes, rainy train platforms, and vintage electric organ riffs on portable magnetic decks.',
    location: 'Portland, OR',
    avatarUrl: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-coffee-and-static'],
    genres: ['Lo-fi', 'Ambient'],
    links: {
      bandcamp: 'https://subwayghost.bandcamp.com'
    }
  },
  {
    id: 'artist-paper-parachutes',
    name: 'Paper Parachutes',
    bio: 'Manchester-rooted noise pop and shoegaze outfit balancing walls of fuzz distortion with haunting melody lines and soaring choruses.',
    location: 'Manchester, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-cathedrals-of-rust'],
    genres: ['Alternative', 'Indie Rock'],
    links: {
      bandcamp: 'https://paperparachutes.bandcamp.com'
    }
  },
  {
    id: 'artist-echo-bloom',
    name: 'Echo Bloom',
    bio: 'Ethereal indie pop trio layering shimmering acoustic guitars with synth pads, reverb-soaked percussion, and intimate lyrical vignettes.',
    location: 'Austin, TX',
    avatarUrl: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-static-and-wildflowers'],
    genres: ['Alternative', 'Folk'],
    links: {
      bandcamp: 'https://echobloom.bandcamp.com'
    }
  },
  {
    id: 'artist-rowan-moss',
    name: 'Rowan & The Moss',
    bio: 'Nordic folk singer-songwriter fingerpicking open-tuned acoustic guitars alongside delicate harmonium drones and field recordings of boreal winds.',
    location: 'Oslo, Norway',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-pine-needle-solitude'],
    genres: ['Folk', 'Ambient'],
    links: {
      bandcamp: 'https://rowanmoss.bandcamp.com'
    }
  },
  {
    id: 'artist-canyon-hymns',
    name: 'Canyon Hymns',
    bio: 'Desert acoustic project chronicling high-desert sunsets, mountain passes, and historic mining outposts with banjo, slide guitar, and warm storytelling.',
    location: 'Santa Fe, NM',
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-lanterns-bitter-creek'],
    genres: ['Folk', 'Indie Rock'],
    links: {
      bandcamp: 'https://canyonhymns.bandcamp.com'
    }
  },
  {
    id: 'artist-null-pointer',
    name: 'Null Pointer Ensemble',
    bio: 'Algorithmic tape-music collective experimenting with magnetic deterioration, feedback loops, and decaying electromagnetic impulses.',
    location: 'Stockholm, Sweden',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-abandoned-satellite'],
    genres: ['Experimental', 'Ambient'],
    links: {
      bandcamp: 'https://nullpointerensemble.bandcamp.com'
    }
  },
  {
    id: 'artist-vapor-dilation',
    name: 'Vapor Dilation',
    bio: 'Brooklyn-based multi-instrumentalist manipulating prepared piano strings, broken cassette decks, and distortion modules to build kinetic sonic sculptures.',
    location: 'Brooklyn, NY',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['album-dissolving-frequency'],
    genres: ['Experimental', 'Electronic'],
    links: {
      bandcamp: 'https://vapordilation.bandcamp.com'
    }
  }
];

export const INITIAL_ALBUMS: Album[] = [
  // 1. AMBIENT 1
  {
    id: 'album-resonance-in-grey',
    title: 'Resonance in Grey',
    artistId: 'artist-sora-drift',
    artistName: 'Sora & The Drift',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-14',
    genre: 'Ambient',
    secondaryGenres: ['Electronic', 'Modern Classical'],
    moods: ['Dreamy', 'Atmospheric', 'Calm'],
    description: 'A study in tape saturation and slow-shifting drone architecture, recorded entirely onto 1/4-inch reel-to-reel tape during early morning hours in Tokyo.',
    editorialNote: 'Needle Staff Pick: An astonishingly meditative record that feels suspended between waking dreams and quiet fog.',
    price: 8.0,
    cassettePrice: 14.0,
    vinylPrice: 26.0,
    featured: true,
    tags: ['tape-loop', 'analog-drone', 'tokyo-ambient', 'minimalism'],
    playCount: 1420,
    favoriteCount: 382,
    tracks: [
      {
        id: 'track-rg-1',
        title: 'Shinjuku Dawn Drift',
        trackNumber: 1,
        duration: 342,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: 'track-rg-2',
        title: 'Tape Head Decay',
        trackNumber: 2,
        duration: 289,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: 'track-rg-3',
        title: 'Concrete Garden Rain',
        trackNumber: 3,
        duration: 412,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: 'track-rg-4',
        title: 'Quiet Transmission #4',
        trackNumber: 4,
        duration: 315,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      }
    ]
  },

  // 2. AMBIENT 2
  {
    id: 'album-tidal-memories',
    title: 'Tidal Memories',
    artistId: 'artist-karelian-woods',
    artistName: 'Karelian Woods',
    coverUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-01-20',
    genre: 'Ambient',
    secondaryGenres: ['Drone', 'Acoustic'],
    moods: ['Calm', 'Atmospheric', 'Melancholic'],
    description: 'Sub-zero bowed cello layered with coastal hydrophone recordings from the Westfjords. A tactile journey into silent frozen coastlines.',
    editorialNote: 'A solemn masterpiece of sub-arctic acoustic resonance that rewards deep headphone listening.',
    price: 7.5,
    vinylPrice: 24.0,
    featured: false,
    tags: ['cello', 'hydrophone', 'sub-zero', 'nordic-ambient'],
    playCount: 980,
    favoriteCount: 245,
    tracks: [
      {
        id: 'track-tm-1',
        title: 'Fjord Under Moonlight',
        trackNumber: 1,
        duration: 388,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: 'track-tm-2',
        title: 'Sub-Zero Resonance',
        trackNumber: 2,
        duration: 320,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: 'track-tm-3',
        title: 'Lichen and Basalt',
        trackNumber: 3,
        duration: 405,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: 'track-tm-4',
        title: 'Glacial Drifting',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      }
    ]
  },

  // 3. INDIE ROCK 1
  {
    id: 'album-glass-houses',
    title: 'Glass Houses & Silver Wire',
    artistId: 'artist-midnight-telegraph',
    artistName: 'The Midnight Telegraph',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-02-11',
    genre: 'Indie Rock',
    secondaryGenres: ['Post-Punk', 'Alternative'],
    moods: ['Energetic', 'Melancholic'],
    description: 'Urgent, dynamic guitar riffs intertwined with melancholy lyrical observations of night commutes, rain-soaked platform lamps, and missed connections.',
    editorialNote: 'Sharp, biting guitars meet introspective Bristol post-punk poetry in this breakout independent release.',
    price: 10.0,
    cassettePrice: 15.0,
    vinylPrice: 28.0,
    featured: true,
    tags: ['post-punk', 'bristol-sound', 'angular-guitars', 'lyrical'],
    playCount: 2310,
    favoriteCount: 520,
    tracks: [
      {
        id: 'track-gh-1',
        title: 'Platform Seven',
        trackNumber: 1,
        duration: 215,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: 'track-gh-2',
        title: 'Silver Wire Tangle',
        trackNumber: 2,
        duration: 240,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: 'track-gh-3',
        title: 'Neon Reflection in Puddle',
        trackNumber: 3,
        duration: 198,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: 'track-gh-4',
        title: 'Last Train Eastbound',
        trackNumber: 4,
        duration: 265,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: 'track-gh-5',
        title: 'Glass Houses (Reprise)',
        trackNumber: 5,
        duration: 180,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 4. INDIE ROCK 2
  {
    id: 'album-neon-veranda',
    title: 'Neon Veranda',
    artistId: 'artist-velvet-horizon',
    artistName: 'Velvet Horizon',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-04-05',
    genre: 'Indie Rock',
    secondaryGenres: ['Dream Pop', 'Jangle Pop'],
    moods: ['Dreamy', 'Energetic'],
    description: 'Warm analog chorus effects, sparkling 12-string guitar leads, and buoyant basslines invoking the haze of coastal twilight in Victoria.',
    editorialNote: 'Effortlessly infectious dream-pop that wraps warm melodies around nostalgic, yearning chord changes.',
    price: 9.0,
    vinylPrice: 25.0,
    featured: false,
    tags: ['dream-pop', 'jangle', 'chorus-pedal', 'melbourne-indie'],
    playCount: 1650,
    favoriteCount: 410,
    tracks: [
      {
        id: 'track-nv-1',
        title: 'Sunburst Balcony',
        trackNumber: 1,
        duration: 228,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: 'track-nv-2',
        title: 'Summer Haze Silhouette',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: 'track-nv-3',
        title: 'Coastal Highway 1',
        trackNumber: 3,
        duration: 210,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: 'track-nv-4',
        title: 'Twilight Reverie',
        trackNumber: 4,
        duration: 275,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 5. ELECTRONIC 1
  {
    id: 'album-modular-sunsets',
    title: 'Modular Sunsets',
    artistId: 'artist-kuroshio-pulse',
    artistName: 'Kuroshio Pulse',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-02-28',
    genre: 'Electronic',
    secondaryGenres: ['Techno', 'Modular Synth'],
    moods: ['Energetic', 'Focused', 'Atmospheric'],
    description: 'Recorded live directly to two-track from a sprawling Eurorack system. Driving polyrhythms meet warm warm diode ladders and evolving acid sequences.',
    editorialNote: 'A thrilling, tactile analog journey that breathes human energy into modular synthesis.',
    price: 11.0,
    cassettePrice: 16.0,
    vinylPrice: 30.0,
    featured: true,
    tags: ['eurorack', 'live-techno', 'analog-modular', 'berlin-underground'],
    playCount: 2890,
    favoriteCount: 640,
    tracks: [
      {
        id: 'track-ms-1',
        title: 'Phase Gate Activation',
        trackNumber: 1,
        duration: 365,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: 'track-ms-2',
        title: 'Diode Ladder Bloom',
        trackNumber: 2,
        duration: 330,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: 'track-ms-3',
        title: 'Resonance at 3AM',
        trackNumber: 3,
        duration: 410,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: 'track-ms-4',
        title: 'Clock Division Flux',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: 'track-ms-5',
        title: 'Warm Ground State',
        trackNumber: 5,
        duration: 380,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },

  // 6. ELECTRONIC 2
  {
    id: 'album-subsurface-echoes',
    title: 'Subsurface Echoes',
    artistId: 'artist-aura-decay',
    artistName: 'Aura Decay',
    coverUrl: 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-02',
    genre: 'Electronic',
    secondaryGenres: ['Dub Techno', 'Ambient'],
    moods: ['Atmospheric', 'Focused', 'Dreamy'],
    description: 'Deep reverberant chords echoing across subterranean chambers, supported by submerged 808 percussion and shimmering spectral clouds.',
    editorialNote: 'Immersive dub-techno textures that feel like diving through moonlit ocean currents.',
    price: 8.5,
    vinylPrice: 27.0,
    featured: false,
    tags: ['dub-techno', 'sub-bass', 'deep-listening', 'granular'],
    playCount: 1720,
    favoriteCount: 390,
    tracks: [
      {
        id: 'track-se-1',
        title: 'Chamber Reverb Alpha',
        trackNumber: 1,
        duration: 350,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: 'track-se-2',
        title: 'Granular Abyss',
        trackNumber: 2,
        duration: 390,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: 'track-se-3',
        title: 'Hydrostatic Pulse',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: 'track-se-4',
        title: 'Submerged Silhouette',
        trackNumber: 4,
        duration: 420,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },

  // 7. JAZZ 1
  {
    id: 'album-blue-velvet-nocturne',
    title: 'Blue Velvet Nocturne',
    artistId: 'artist-dusk-trio',
    artistName: 'Miles & The Dusk Trio',
    coverUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-01-15',
    genre: 'Jazz',
    secondaryGenres: ['Modal Jazz', 'Noir Jazz'],
    moods: ['Melancholic', 'Calm', 'Atmospheric'],
    description: 'Smoky Chicago club intimacy captured live in one evening. Brushed drums, warm upright double bass, and mournful muted trumpet melodies.',
    editorialNote: 'A classic modern noir jazz performance dripping with late-night atmosphere and effortless musicality.',
    price: 12.0,
    vinylPrice: 32.0,
    featured: true,
    tags: ['noir-jazz', 'muted-trumpet', 'chicago-jazz', 'midnight-vibes'],
    playCount: 3100,
    favoriteCount: 710,
    tracks: [
      {
        id: 'track-bvn-1',
        title: 'Brushed Snare & Rain',
        trackNumber: 1,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: 'track-bvn-2',
        title: 'Muted Brass Soliloquy',
        trackNumber: 2,
        duration: 285,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: 'track-bvn-3',
        title: 'Velvet Stool Waltz',
        trackNumber: 3,
        duration: 340,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: 'track-bvn-4',
        title: 'Streetlamp Shadows',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: 'track-bvn-5',
        title: 'Last Call at Green Mill',
        trackNumber: 5,
        duration: 375,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },

  // 8. JAZZ 2
  {
    id: 'album-monks-pendulum',
    title: "Monk's Pendulum",
    artistId: 'artist-astral-quarter',
    artistName: 'Astral Quarter',
    coverUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-22',
    genre: 'Jazz',
    secondaryGenres: ['Spiritual Jazz', 'Modal'],
    moods: ['Focused', 'Energetic'],
    description: 'Ascending modal piano phrases against syncopated polyrhythmic percussion and wandering double bass solos, paying homage to thelonious swing and modern cosmic jazz.',
    editorialNote: 'Spiritual and kinetic, Astral Quarter channels timeless London jazz energy into brilliant modern arrangements.',
    price: 10.5,
    vinylPrice: 29.0,
    featured: false,
    tags: ['spiritual-jazz', 'rhodes-piano', 'modal', 'london-scene'],
    playCount: 1450,
    favoriteCount: 330,
    tracks: [
      {
        id: 'track-mp-1',
        title: 'Cosmic Pendulum',
        trackNumber: 1,
        duration: 360,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: 'track-mp-2',
        title: 'Modal Ascension',
        trackNumber: 2,
        duration: 395,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: 'track-mp-3',
        title: 'Syncopated Meridian',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: 'track-mp-4',
        title: 'Astral Coda',
        trackNumber: 4,
        duration: 440,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },

  // 9. LO-FI 1
  {
    id: 'album-midnight-rain-cassette',
    title: 'Midnight Rain & Cassette Tape',
    artistId: 'artist-nami-beats',
    artistName: 'Nami Beats',
    coverUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-02-04',
    genre: 'Lo-fi',
    secondaryGenres: ['Hip Hop', 'Chillhop', 'Ambient'],
    moods: ['Calm', 'Dreamy', 'Focused'],
    description: 'Dusty vinyl chops, warm Rhodes chords, and soothing field recordings of midnight rainfall tapping against Japanese cedar shingles.',
    editorialNote: 'The ultimate late-night study companion: analog warmth meets relaxed downtempo rhythm.',
    price: 7.0,
    cassettePrice: 14.0,
    featured: true,
    tags: ['lofi-hiphop', 'rain-sounds', 'sp404', 'tape-hiss', 'chillout'],
    playCount: 4200,
    favoriteCount: 920,
    tracks: [
      {
        id: 'track-mr-1',
        title: 'Rain on Shingles',
        trackNumber: 1,
        duration: 172,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: 'track-mr-2',
        title: 'Matcha & Old Cassettes',
        trackNumber: 2,
        duration: 165,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: 'track-mr-3',
        title: 'Gion Alley at 2AM',
        trackNumber: 3,
        duration: 184,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: 'track-mr-4',
        title: 'Warm Blanket Rhodes',
        trackNumber: 4,
        duration: 158,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: 'track-mr-5',
        title: 'Slumbering Tramway',
        trackNumber: 5,
        duration: 190,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },

  // 10. LO-FI 2
  {
    id: 'album-coffee-and-static',
    title: 'Coffee & Static',
    artistId: 'artist-subway-ghost',
    artistName: 'Subway Ghost',
    coverUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-18',
    genre: 'Lo-fi',
    secondaryGenres: ['Ambient', 'Indie Folk'],
    moods: ['Melancholic', 'Focused', 'Calm'],
    description: 'Wobbly tape loops of upright piano chords, muffled subway announcements, and crackling vinyl recordings made in quiet Portland cafes.',
    editorialNote: 'Gently melancholy and delightfully cozy. A tape-warped sonic postcard from the Pacific Northwest.',
    price: 6.5,
    cassettePrice: 13.0,
    featured: false,
    tags: ['tape-wobble', 'portland', 'coffee-shop', 'piano-loops'],
    playCount: 1840,
    favoriteCount: 430,
    tracks: [
      {
        id: 'track-cs-1',
        title: 'Burnside Bridge Mist',
        trackNumber: 1,
        duration: 185,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: 'track-cs-2',
        title: 'Drip Coffee Routine',
        trackNumber: 2,
        duration: 170,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: 'track-cs-3',
        title: 'Torn Paperback Page',
        trackNumber: 3,
        duration: 195,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: 'track-cs-4',
        title: 'MAX Train Reflection',
        trackNumber: 4,
        duration: 160,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },

  // 11. ALTERNATIVE 1
  {
    id: 'album-cathedrals-of-rust',
    title: 'Cathedrals of Rust',
    artistId: 'artist-paper-parachutes',
    artistName: 'Paper Parachutes',
    coverUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-01-28',
    genre: 'Alternative',
    secondaryGenres: ['Shoegaze', 'Noise Pop'],
    moods: ['Melancholic', 'Atmospheric', 'Energetic'],
    description: 'Towering walls of fuzz guitar distortion enveloped in angelic harmonic vocals, exploring post-industrial decay and youth memory.',
    editorialNote: 'A thrilling shoegaze triumph with thunderous drums and melancholic sweetness in every chord swell.',
    price: 9.5,
    vinylPrice: 28.0,
    featured: true,
    tags: ['shoegaze', 'wall-of-sound', 'fuzz', 'manchester'],
    playCount: 2650,
    favoriteCount: 580,
    tracks: [
      {
        id: 'track-cr-1',
        title: 'Iron Spire Collapse',
        trackNumber: 1,
        duration: 255,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: 'track-cr-2',
        title: 'Sulphur Sky Gaze',
        trackNumber: 2,
        duration: 278,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: 'track-cr-3',
        title: 'Velvet Distortion',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: 'track-cr-4',
        title: 'Echoes in Abandoned Warehouses',
        trackNumber: 4,
        duration: 240,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: 'track-cr-5',
        title: 'Cathedrals (Outro)',
        trackNumber: 5,
        duration: 220,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },

  // 12. ALTERNATIVE 2
  {
    id: 'album-static-and-wildflowers',
    title: 'Static & Wildflowers',
    artistId: 'artist-echo-bloom',
    artistName: 'Echo Bloom',
    coverUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-10',
    genre: 'Alternative',
    secondaryGenres: ['Indie Pop', 'Chamber Pop'],
    moods: ['Dreamy', 'Melancholic'],
    description: 'Delicate guitar arpeggios dancing around warm acoustic strings, analog organ pads, and bittersweet vocal harmonies about passing seasons.',
    editorialNote: 'Poignant, luminous indie folk-rock with deeply moving harmonies and organic instrumentation.',
    price: 8.5,
    vinylPrice: 26.0,
    featured: false,
    tags: ['chamber-pop', 'warm-strings', 'bittersweet', 'austin-music'],
    playCount: 1390,
    favoriteCount: 310,
    tracks: [
      {
        id: 'track-sw-1',
        title: 'Morning Bloom Petals',
        trackNumber: 1,
        duration: 212,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: 'track-sw-2',
        title: 'Dust on the Lens',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: 'track-sw-3',
        title: 'Prairie Wind Hymnal',
        trackNumber: 3,
        duration: 260,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: 'track-sw-4',
        title: 'Sundown in Marfa',
        trackNumber: 4,
        duration: 230,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },

  // 13. FOLK 1
  {
    id: 'album-pine-needle-solitude',
    title: 'Pine Needle Solitude',
    artistId: 'artist-rowan-moss',
    artistName: 'Rowan & The Moss',
    coverUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-02-17',
    genre: 'Folk',
    secondaryGenres: ['Acoustic', 'Nordic Folk'],
    moods: ['Calm', 'Melancholic', 'Atmospheric'],
    description: 'Intimate fingerpicked acoustic recordings in an isolated timber cabin outside Oslo. Harmonium drones and woodsmoke field textures embrace every note.',
    editorialNote: 'Breathtaking Nordic acoustic simplicity. You can hear the crackle of the hearth and the breath of the wilderness.',
    price: 8.0,
    vinylPrice: 25.0,
    featured: false,
    tags: ['fingerpicking', 'harmonium', 'cabin-recordings', 'norwegian-folk'],
    playCount: 1780,
    favoriteCount: 460,
    tracks: [
      {
        id: 'track-pns-1',
        title: 'Birch Bark Kindling',
        trackNumber: 1,
        duration: 220,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: 'track-pns-2',
        title: 'Cabin Chimney Smoke',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: 'track-pns-3',
        title: 'Mossy Ridge Path',
        trackNumber: 3,
        duration: 205,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: 'track-pns-4',
        title: 'Winter Solstice Lullaby',
        trackNumber: 4,
        duration: 280,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      }
    ]
  },

  // 14. FOLK 2
  {
    id: 'album-lanterns-bitter-creek',
    title: 'Lanterns Over Bitter Creek',
    artistId: 'artist-canyon-hymns',
    artistName: 'Canyon Hymns',
    coverUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-29',
    genre: 'Folk',
    secondaryGenres: ['Americana', 'Desert Folk'],
    moods: ['Dreamy', 'Calm'],
    description: 'High-desert acoustic ballads propelled by open-back banjo, pedal steel swells, and tales of ghost towns and western starscapes.',
    editorialNote: 'Warm, expansive desert folk with heart-wrenching pedal steel work and timeless storytelling.',
    price: 9.0,
    vinylPrice: 27.0,
    featured: false,
    tags: ['banjo', 'pedal-steel', 'desert-folk', 'santa-fe'],
    playCount: 1210,
    favoriteCount: 290,
    tracks: [
      {
        id: 'track-lbc-1',
        title: 'Red Rock Canyon Dust',
        trackNumber: 1,
        duration: 235,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: 'track-lbc-2',
        title: 'Lantern by the Arroyo',
        trackNumber: 2,
        duration: 250,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: 'track-lbc-3',
        title: 'Silver Dollar Solitude',
        trackNumber: 3,
        duration: 218,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: 'track-lbc-4',
        title: 'Distant Mesa Stars',
        trackNumber: 4,
        duration: 275,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: 'track-lbc-5',
        title: 'Bitter Creek Crossing',
        trackNumber: 5,
        duration: 210,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },

  // 15. EXPERIMENTAL 1
  {
    id: 'album-abandoned-satellite',
    title: 'Tape Loops for an Abandoned Satellite',
    artistId: 'artist-null-pointer',
    artistName: 'Null Pointer Ensemble',
    coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-01-08',
    genre: 'Experimental',
    secondaryGenres: ['Drone', 'Tape Music', 'Sound Art'],
    moods: ['Atmospheric', 'Focused', 'Dreamy'],
    description: 'Deteriorating cassette loops and modular electromagnetic hydrophone feeds simulating forgotten orbital transmissions decaying in deep orbit.',
    editorialNote: 'A haunting and hypnotic study of sound decay, magnetic tape mechanics, and infinite orbital loneliness.',
    price: 10.0,
    cassettePrice: 18.0,
    vinylPrice: 30.0,
    featured: true,
    tags: ['tape-decay', 'space-drone', 'sound-art', 'electroacoustic'],
    playCount: 1950,
    favoriteCount: 480,
    tracks: [
      {
        id: 'track-as-1',
        title: 'Telemetry Beacon 04',
        trackNumber: 1,
        duration: 410,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: 'track-as-2',
        title: 'Decaying Magnetic Oxide',
        trackNumber: 2,
        duration: 380,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: 'track-as-3',
        title: 'Geostationary Graveyard Orbit',
        trackNumber: 3,
        duration: 460,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: 'track-as-4',
        title: 'Solar Wind Interference',
        trackNumber: 4,
        duration: 335,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },

  // 16. EXPERIMENTAL 2
  {
    id: 'album-dissolving-frequency',
    title: 'Dissolving Frequency',
    artistId: 'artist-vapor-dilation',
    artistName: 'Vapor Dilation',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-31',
    genre: 'Experimental',
    secondaryGenres: ['Noise', 'Glitch', 'Industrial'],
    moods: ['Energetic', 'Atmospheric', 'Melancholic'],
    description: 'Prepared piano wired into analog distortion pedals, broken clockwork mechanisms, and granulated radio sweeps colliding in rhythmic waves.',
    editorialNote: 'Raw, abrasive, yet astonishingly graceful. A collision between classical acoustic preparation and modern noise architecture.',
    price: 9.5,
    vinylPrice: 29.0,
    featured: false,
    tags: ['prepared-piano', 'glitch', 'analog-noise', 'brooklyn-experimental'],
    playCount: 1120,
    favoriteCount: 270,
    tracks: [
      {
        id: 'track-df-1',
        title: 'Hammer on Copper Wire',
        trackNumber: 1,
        duration: 290,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: 'track-df-2',
        title: 'Clockwork Detonation',
        trackNumber: 2,
        duration: 315,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: 'track-df-3',
        title: 'Spectral Granulation',
        trackNumber: 3,
        duration: 360,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: 'track-df-4',
        title: 'Frequency Dissolve into Ash',
        trackNumber: 4,
        duration: 340,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      }
    ]
  }
];
