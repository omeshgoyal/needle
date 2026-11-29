import { Album, Announcement, Artist, GenreInfo } from '../types';

export const INITIAL_GENRES: GenreInfo[] = [
  {
    id: '40000000-0000-4000-8000-000000000001',
    name: 'Ambient',
    slug: 'ambient',
    description:
      'Tape-saturated soundscapes, modular drones, field recordings, and meditative spatial compositions.'
  },
  {
    id: '40000000-0000-4000-8000-000000000002',
    name: 'Indie Rock',
    slug: 'indie-rock',
    description:
      'Guitar-driven independent songwriting spanning post-punk angularity, jangle pop, and coastal dream pop.'
  },
  {
    id: '40000000-0000-4000-8000-000000000003',
    name: 'Electronic',
    slug: 'electronic',
    description:
      'Hardware techno, Eurorack experiments, dub-techno depths, and kinetic late-night club architectures.'
  },
  {
    id: '40000000-0000-4000-8000-000000000004',
    name: 'Jazz',
    slug: 'jazz',
    description:
      'Modal improvisation, smoky nocturnal ensembles, spiritual brass, and contemporary acoustic quartets.'
  },
  {
    id: '40000000-0000-4000-8000-000000000005',
    name: 'Lo-fi',
    slug: 'lo-fi',
    description:
      'Dusty SP-404 grooves, wobbly cassette loops, warm Rhodes chords, and intimate bedroom tape diaries.'
  },
  {
    id: '40000000-0000-4000-8000-000000000006',
    name: 'Alternative',
    slug: 'alternative',
    description:
      'Shoegaze walls of sound, chamber pop arrangements, and genre-blurring independent storytelling.'
  },
  {
    id: '40000000-0000-4000-8000-000000000007',
    name: 'Folk',
    slug: 'folk',
    description:
      'Fingerpicked acoustic ballads, Nordic harmonium drones, desert Americana, and intimate cabin recordings.'
  },
  {
    id: '40000000-0000-4000-8000-000000000008',
    name: 'Experimental',
    slug: 'experimental',
    description:
      'Electroacoustic sound art, prepared instruments, decaying tape transmissions, and avant-garde sonic sculpture.'
  }
];

export const INITIAL_ARTISTS: Artist[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    ownerId: null,
    slug: 'artist-sora-drift',
    name: 'Sora & The Drift',
    bio: 'Sound designer and analog synth archivist based in Shibuya. Sculpting micro-tonal ambient spaces through weathered reel-to-reel tape decks and modular synthesis.',
    location: 'Tokyo, Japan',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000017'
    ],
    genres: ['Ambient', 'Electronic'],
    followerCount: 1420,
    isSample: true,
    links: {
      website: 'https://soradrift.audio',
      instagram: 'https://instagram.com/soradrift.audio',
      mastodon: 'https://mastodon.social/@soradrift'
    },
    createdAt: '2024-05-12T09:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    ownerId: null,
    slug: 'artist-karelian-woods',
    name: 'Karelian Woods',
    bio: 'Minimalist composer working with field recordings of sub-arctic tundra, treated acoustic cellos, and low-frequency resonant chambers.',
    location: 'Reykjavík, Iceland',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000002',
      '20000000-0000-4000-8000-000000000018'
    ],
    genres: ['Ambient', 'Experimental'],
    followerCount: 980,
    isSample: true,
    links: {
      website: 'https://karelianwoods.is',
      mastodon: 'https://mastodon.art/@karelianwoods'
    },
    createdAt: '2024-06-04T12:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    ownerId: null,
    slug: 'artist-midnight-telegraph',
    name: 'The Midnight Telegraph',
    bio: 'Post-punk four-piece blending angular basslines with jangle-pop sensibilities and poetic reflections on urban insomnia.',
    location: 'Bristol, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000003',
      '20000000-0000-4000-8000-000000000019'
    ],
    genres: ['Indie Rock', 'Alternative'],
    followerCount: 1890,
    isSample: true,
    links: {
      website: 'https://midnighttelegraph.uk',
      instagram: 'https://instagram.com/midnighttelegraph',
      twitter: 'https://twitter.com/midtelegraph'
    },
    createdAt: '2024-04-18T14:30:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    ownerId: null,
    slug: 'artist-velvet-horizon',
    name: 'Velvet Horizon',
    bio: 'Sun-drenched dream pop collective driven by chorus-heavy Fender Jaguars, vintage drum machines, and harmonic dual vocals.',
    location: 'Melbourne, Australia',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000004',
      '20000000-0000-4000-8000-000000000020'
    ],
    genres: ['Indie Rock', 'Lo-fi'],
    followerCount: 1340,
    isSample: true,
    links: {
      website: 'https://velvethorizon.au',
      instagram: 'https://instagram.com/velvethorizonband'
    },
    createdAt: '2024-07-09T08:15:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    ownerId: null,
    slug: 'artist-kuroshio-pulse',
    name: 'Kuroshio Pulse',
    bio: 'Hardware techno producer forging organic polyrhythmic grooves with Buchla modular arrays and live distortion pedals.',
    location: 'Berlin, Germany',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000005',
      '20000000-0000-4000-8000-000000000021'
    ],
    genres: ['Electronic', 'Experimental'],
    followerCount: 2450,
    isSample: true,
    links: {
      website: 'https://kuroshiopulse.de',
      instagram: 'https://instagram.com/kuroshiopulse',
      mastodon: 'https://mastodon.social/@kuroshiopulse'
    },
    createdAt: '2024-03-25T18:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    ownerId: null,
    slug: 'artist-aura-decay',
    name: 'Aura Decay',
    bio: 'Electronic artist weaving deep ambient dubscapes, granular synthesis clouds, and sub-bass frequencies crafted for late-night listening.',
    location: 'Montréal, Canada',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000006',
      '20000000-0000-4000-8000-000000000022'
    ],
    genres: ['Electronic', 'Ambient'],
    followerCount: 1610,
    isSample: true,
    links: {
      website: 'https://auradecay.ca',
      instagram: 'https://instagram.com/auradecay'
    },
    createdAt: '2024-08-14T16:45:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000007',
    ownerId: null,
    slug: 'artist-dusk-trio',
    name: 'Miles & The Dusk Trio',
    bio: 'Midnight jazz ensemble fusing smoky hard-bop improvisation with cinematic noir textures and brushed snare dynamics.',
    location: 'Chicago, IL',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000007',
      '20000000-0000-4000-8000-000000000023'
    ],
    genres: ['Jazz', 'Lo-fi'],
    followerCount: 2780,
    isSample: true,
    links: {
      website: 'https://dusktrio.jazz',
      instagram: 'https://instagram.com/milesdusktrio'
    },
    createdAt: '2024-02-10T21:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    ownerId: null,
    slug: 'artist-astral-quarter',
    name: 'Astral Quarter',
    bio: 'Contemporary spiritual jazz quartet exploring modal scales, upright bass ostinatos, and Rhodes electric piano improvisations.',
    location: 'London, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000008',
      '20000000-0000-4000-8000-000000000024'
    ],
    genres: ['Jazz', 'Experimental'],
    followerCount: 1540,
    isSample: true,
    links: {
      website: 'https://astralquarter.co.uk',
      twitter: 'https://twitter.com/astralquarter'
    },
    createdAt: '2024-09-02T11:20:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000009',
    ownerId: null,
    slug: 'artist-nami-beats',
    name: 'Nami Beats',
    bio: 'Bedroom producer crafting dusty SP-404 grooves, vinyl crackle loops, and mellow jazz piano cuts recorded through cassette heads.',
    location: 'Kyoto, Japan',
    avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000009',
      '20000000-0000-4000-8000-000000000025'
    ],
    genres: ['Lo-fi', 'Electronic'],
    followerCount: 3620,
    isSample: true,
    links: {
      website: 'https://namibeats.jp',
      instagram: 'https://instagram.com/namibeats.kyoto'
    },
    createdAt: '2024-01-22T07:30:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000010',
    ownerId: null,
    slug: 'artist-subway-ghost',
    name: 'Subway Ghost',
    bio: 'Tape-loop explorer capturing morning commutes, rainy train platforms, and vintage electric organ riffs on portable magnetic decks.',
    location: 'Portland, OR',
    avatarUrl: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000010',
      '20000000-0000-4000-8000-000000000026'
    ],
    genres: ['Lo-fi', 'Ambient'],
    followerCount: 1730,
    isSample: true,
    links: {
      website: 'https://subwayghost.fm',
      mastodon: 'https://mastodon.social/@subwayghost'
    },
    createdAt: '2024-10-05T15:10:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000011',
    ownerId: null,
    slug: 'artist-paper-parachutes',
    name: 'Paper Parachutes',
    bio: 'Manchester-rooted noise pop and shoegaze outfit balancing walls of fuzz distortion with haunting melody lines and soaring choruses.',
    location: 'Manchester, UK',
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000011',
      '20000000-0000-4000-8000-000000000027'
    ],
    genres: ['Alternative', 'Indie Rock'],
    followerCount: 2140,
    isSample: true,
    links: {
      website: 'https://paperparachutes.uk',
      instagram: 'https://instagram.com/paperparachutes'
    },
    createdAt: '2024-05-30T19:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000012',
    ownerId: null,
    slug: 'artist-echo-bloom',
    name: 'Echo Bloom',
    bio: 'Ethereal indie pop trio layering shimmering acoustic guitars with synth pads, reverb-soaked percussion, and intimate lyrical vignettes.',
    location: 'Austin, TX',
    avatarUrl: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000012',
      '20000000-0000-4000-8000-000000000028'
    ],
    genres: ['Alternative', 'Folk'],
    followerCount: 1260,
    isSample: true,
    links: {
      website: 'https://echobloom.org',
      instagram: 'https://instagram.com/echobloomatx'
    },
    createdAt: '2024-11-11T17:40:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000013',
    ownerId: null,
    slug: 'artist-rowan-moss',
    name: 'Rowan & The Moss',
    bio: 'Nordic folk singer-songwriter fingerpicking open-tuned acoustic guitars alongside delicate harmonium drones and field recordings of boreal winds.',
    location: 'Oslo, Norway',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000013',
      '20000000-0000-4000-8000-000000000029'
    ],
    genres: ['Folk', 'Ambient'],
    followerCount: 1680,
    isSample: true,
    links: {
      website: 'https://rowanandthemoss.no',
      mastodon: 'https://mastodon.art/@rowanmoss'
    },
    createdAt: '2024-06-21T10:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000014',
    ownerId: null,
    slug: 'artist-canyon-hymns',
    name: 'Canyon Hymns',
    bio: 'Desert acoustic project chronicling high-desert sunsets, mountain passes, and historic mining outposts with banjo, slide guitar, and warm storytelling.',
    location: 'Santa Fe, NM',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000014',
      '20000000-0000-4000-8000-000000000030'
    ],
    genres: ['Folk', 'Indie Rock'],
    followerCount: 1120,
    isSample: true,
    links: {
      website: 'https://canyonhymns.com',
      instagram: 'https://instagram.com/canyonhymns'
    },
    createdAt: '2024-08-29T13:15:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000015',
    ownerId: null,
    slug: 'artist-null-pointer',
    name: 'Null Pointer Ensemble',
    bio: 'Algorithmic tape-music collective experimenting with magnetic deterioration, feedback loops, and decaying electromagnetic impulses.',
    location: 'Stockholm, Sweden',
    avatarUrl: 'https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000015',
      '20000000-0000-4000-8000-000000000031'
    ],
    genres: ['Experimental', 'Ambient'],
    followerCount: 1490,
    isSample: true,
    links: {
      website: 'https://nullpointer.se',
      mastodon: 'https://mastodon.social/@nullpointerensemble'
    },
    createdAt: '2024-03-04T09:45:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000016',
    ownerId: null,
    slug: 'artist-vapor-dilation',
    name: 'Vapor Dilation',
    bio: 'Brooklyn-based multi-instrumentalist manipulating prepared piano strings, broken cassette decks, and distortion modules to build kinetic sonic sculptures.',
    location: 'Brooklyn, NY',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    albumIds: [
      '20000000-0000-4000-8000-000000000016',
      '20000000-0000-4000-8000-000000000032'
    ],
    genres: ['Experimental', 'Electronic'],
    followerCount: 1090,
    isSample: true,
    links: {
      website: 'https://vapordilation.nyc',
      instagram: 'https://instagram.com/vapordilation'
    },
    createdAt: '2024-09-19T20:00:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000017',
    ownerId: null,
    slug: 'artist-halcyon-harbor',
    name: 'Halcyon Harbor',
    bio: 'Lisbon electroacoustic duo combining maritime field recordings, bowed vibraphone, and warm tape echo along Atlantic coastlines.',
    location: 'Lisbon, Portugal',
    avatarUrl: 'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['20000000-0000-4000-8000-000000000033'],
    genres: ['Ambient', 'Folk'],
    followerCount: 845,
    isSample: true,
    links: {
      website: 'https://halcyonharbor.pt',
      instagram: 'https://instagram.com/halcyonharbor'
    },
    createdAt: '2025-01-11T10:30:00.000Z'
  },
  {
    id: '10000000-0000-4000-8000-000000000018',
    ownerId: null,
    slug: 'artist-glass-pendulum',
    name: 'Glass Pendulum',
    bio: 'Seoul electronic producer blending IDM breakbeats, crystalline FM synthesis, and nocturnal city ambience recorded around Euljiro.',
    location: 'Seoul, South Korea',
    avatarUrl: 'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?auto=format&fit=crop&w=400&q=80',
    headerUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=80',
    albumIds: ['20000000-0000-4000-8000-000000000034'],
    genres: ['Electronic', 'Lo-fi'],
    followerCount: 1310,
    isSample: true,
    links: {
      website: 'https://glasspendulum.kr',
      twitter: 'https://twitter.com/glasspendulumkr'
    },
    createdAt: '2025-02-05T15:00:00.000Z'
  }
];

export const INITIAL_ALBUMS: Album[] = [
  // 1. AMBIENT 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'album-resonance-in-grey',
    title: 'Resonance in Grey',
    artistId: '10000000-0000-4000-8000-000000000001',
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
    isPublished: true,
    isSample: true,
    tags: ['tape-loop', 'analog-drone', 'tokyo-ambient', 'minimalism'],
    playCount: 1420,
    favoriteCount: 382,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000001',
        albumId: '20000000-0000-4000-8000-000000000001',
        title: 'Shinjuku Dawn Drift',
        trackNumber: 1,
        duration: 342,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000002',
        albumId: '20000000-0000-4000-8000-000000000001',
        title: 'Tape Head Decay',
        trackNumber: 2,
        duration: 289,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000003',
        albumId: '20000000-0000-4000-8000-000000000001',
        title: 'Concrete Garden Rain',
        trackNumber: 3,
        duration: 412,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000004',
        albumId: '20000000-0000-4000-8000-000000000001',
        title: 'Quiet Transmission #4',
        trackNumber: 4,
        duration: 315,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      }
    ]
  },

  // 2. AMBIENT 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000002',
    slug: 'album-tidal-memories',
    title: 'Tidal Memories',
    artistId: '10000000-0000-4000-8000-000000000002',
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
    isPublished: true,
    isSample: true,
    tags: ['cello', 'hydrophone', 'sub-zero', 'nordic-ambient'],
    playCount: 980,
    favoriteCount: 245,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000005',
        albumId: '20000000-0000-4000-8000-000000000002',
        title: 'Fjord Under Moonlight',
        trackNumber: 1,
        duration: 388,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000006',
        albumId: '20000000-0000-4000-8000-000000000002',
        title: 'Sub-Zero Resonance',
        trackNumber: 2,
        duration: 320,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000007',
        albumId: '20000000-0000-4000-8000-000000000002',
        title: 'Lichen and Basalt',
        trackNumber: 3,
        duration: 405,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000008',
        albumId: '20000000-0000-4000-8000-000000000002',
        title: 'Glacial Drifting',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      }
    ]
  },

  // 3. INDIE ROCK 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000003',
    slug: 'album-glass-houses',
    title: 'Glass Houses & Silver Wire',
    artistId: '10000000-0000-4000-8000-000000000003',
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
    isPublished: true,
    isSample: true,
    tags: ['post-punk', 'bristol-sound', 'angular-guitars', 'lyrical'],
    playCount: 2310,
    favoriteCount: 520,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000009',
        albumId: '20000000-0000-4000-8000-000000000003',
        title: 'Platform Seven',
        trackNumber: 1,
        duration: 215,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000010',
        albumId: '20000000-0000-4000-8000-000000000003',
        title: 'Silver Wire Tangle',
        trackNumber: 2,
        duration: 240,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000011',
        albumId: '20000000-0000-4000-8000-000000000003',
        title: 'Neon Reflection in Puddle',
        trackNumber: 3,
        duration: 198,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000012',
        albumId: '20000000-0000-4000-8000-000000000003',
        title: 'Last Train Eastbound',
        trackNumber: 4,
        duration: 265,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000013',
        albumId: '20000000-0000-4000-8000-000000000003',
        title: 'Glass Houses (Reprise)',
        trackNumber: 5,
        duration: 180,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 4. INDIE ROCK 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000004',
    slug: 'album-neon-veranda',
    title: 'Neon Veranda',
    artistId: '10000000-0000-4000-8000-000000000004',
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
    isPublished: true,
    isSample: true,
    tags: ['dream-pop', 'jangle', 'chorus-pedal', 'melbourne-indie'],
    playCount: 1650,
    favoriteCount: 410,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000014',
        albumId: '20000000-0000-4000-8000-000000000004',
        title: 'Sunburst Balcony',
        trackNumber: 1,
        duration: 228,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000015',
        albumId: '20000000-0000-4000-8000-000000000004',
        title: 'Summer Haze Silhouette',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000016',
        albumId: '20000000-0000-4000-8000-000000000004',
        title: 'Coastal Highway 1',
        trackNumber: 3,
        duration: 210,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000017',
        albumId: '20000000-0000-4000-8000-000000000004',
        title: 'Twilight Reverie',
        trackNumber: 4,
        duration: 275,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 5. ELECTRONIC 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000005',
    slug: 'album-modular-sunsets',
    title: 'Modular Sunsets',
    artistId: '10000000-0000-4000-8000-000000000005',
    artistName: 'Kuroshio Pulse',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-02-28',
    genre: 'Electronic',
    secondaryGenres: ['Techno', 'Modular Synth'],
    moods: ['Energetic', 'Focused', 'Atmospheric'],
    description: 'Recorded live directly to two-track from a sprawling Eurorack system. Driving polyrhythms meet warm diode ladders and evolving acid sequences.',
    editorialNote: 'A thrilling, tactile analog journey that breathes human energy into modular synthesis.',
    price: 11.0,
    cassettePrice: 16.0,
    vinylPrice: 30.0,
    featured: true,
    isPublished: true,
    isSample: true,
    tags: ['eurorack', 'live-techno', 'analog-modular', 'berlin-underground'],
    playCount: 2890,
    favoriteCount: 640,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000018',
        albumId: '20000000-0000-4000-8000-000000000005',
        title: 'Phase Gate Activation',
        trackNumber: 1,
        duration: 365,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000019',
        albumId: '20000000-0000-4000-8000-000000000005',
        title: 'Diode Ladder Bloom',
        trackNumber: 2,
        duration: 330,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000020',
        albumId: '20000000-0000-4000-8000-000000000005',
        title: 'Resonance at 3AM',
        trackNumber: 3,
        duration: 410,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000021',
        albumId: '20000000-0000-4000-8000-000000000005',
        title: 'Clock Division Flux',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000022',
        albumId: '20000000-0000-4000-8000-000000000005',
        title: 'Warm Ground State',
        trackNumber: 5,
        duration: 380,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },

  // 6. ELECTRONIC 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000006',
    slug: 'album-subsurface-echoes',
    title: 'Subsurface Echoes',
    artistId: '10000000-0000-4000-8000-000000000006',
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
    isPublished: true,
    isSample: true,
    tags: ['dub-techno', 'sub-bass', 'deep-listening', 'granular'],
    playCount: 1720,
    favoriteCount: 390,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000023',
        albumId: '20000000-0000-4000-8000-000000000006',
        title: 'Chamber Reverb Alpha',
        trackNumber: 1,
        duration: 350,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000024',
        albumId: '20000000-0000-4000-8000-000000000006',
        title: 'Granular Abyss',
        trackNumber: 2,
        duration: 390,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000025',
        albumId: '20000000-0000-4000-8000-000000000006',
        title: 'Hydrostatic Pulse',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000026',
        albumId: '20000000-0000-4000-8000-000000000006',
        title: 'Submerged Silhouette',
        trackNumber: 4,
        duration: 420,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },

  // 7. JAZZ 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000007',
    slug: 'album-blue-velvet-nocturne',
    title: 'Blue Velvet Nocturne',
    artistId: '10000000-0000-4000-8000-000000000007',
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
    isPublished: true,
    isSample: true,
    tags: ['noir-jazz', 'muted-trumpet', 'chicago-jazz', 'midnight-vibes'],
    playCount: 3100,
    favoriteCount: 710,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000027',
        albumId: '20000000-0000-4000-8000-000000000007',
        title: 'Brushed Snare & Rain',
        trackNumber: 1,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000028',
        albumId: '20000000-0000-4000-8000-000000000007',
        title: 'Muted Brass Soliloquy',
        trackNumber: 2,
        duration: 285,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000029',
        albumId: '20000000-0000-4000-8000-000000000007',
        title: 'Velvet Stool Waltz',
        trackNumber: 3,
        duration: 340,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000030',
        albumId: '20000000-0000-4000-8000-000000000007',
        title: 'Streetlamp Shadows',
        trackNumber: 4,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000031',
        albumId: '20000000-0000-4000-8000-000000000007',
        title: 'Last Call at Green Mill',
        trackNumber: 5,
        duration: 375,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },

  // 8. JAZZ 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000008',
    slug: 'album-monks-pendulum',
    title: "Monk's Pendulum",
    artistId: '10000000-0000-4000-8000-000000000008',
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
    isPublished: true,
    isSample: true,
    tags: ['spiritual-jazz', 'rhodes-piano', 'modal', 'london-scene'],
    playCount: 1450,
    favoriteCount: 330,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000032',
        albumId: '20000000-0000-4000-8000-000000000008',
        title: 'Cosmic Pendulum',
        trackNumber: 1,
        duration: 360,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000033',
        albumId: '20000000-0000-4000-8000-000000000008',
        title: 'Modal Ascension',
        trackNumber: 2,
        duration: 395,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000034',
        albumId: '20000000-0000-4000-8000-000000000008',
        title: 'Syncopated Meridian',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000035',
        albumId: '20000000-0000-4000-8000-000000000008',
        title: 'Astral Coda',
        trackNumber: 4,
        duration: 440,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },

  // 9. LO-FI 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000009',
    slug: 'album-midnight-rain-cassette',
    title: 'Midnight Rain & Cassette Tape',
    artistId: '10000000-0000-4000-8000-000000000009',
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
    isPublished: true,
    isSample: true,
    tags: ['lofi-hiphop', 'rain-sounds', 'sp404', 'tape-hiss', 'chillout'],
    playCount: 4200,
    favoriteCount: 920,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000036',
        albumId: '20000000-0000-4000-8000-000000000009',
        title: 'Rain on Shingles',
        trackNumber: 1,
        duration: 172,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000037',
        albumId: '20000000-0000-4000-8000-000000000009',
        title: 'Matcha & Old Cassettes',
        trackNumber: 2,
        duration: 165,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000038',
        albumId: '20000000-0000-4000-8000-000000000009',
        title: 'Gion Alley at 2AM',
        trackNumber: 3,
        duration: 184,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000039',
        albumId: '20000000-0000-4000-8000-000000000009',
        title: 'Warm Blanket Rhodes',
        trackNumber: 4,
        duration: 158,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000040',
        albumId: '20000000-0000-4000-8000-000000000009',
        title: 'Slumbering Tramway',
        trackNumber: 5,
        duration: 190,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },

  // 10. LO-FI 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000010',
    slug: 'album-coffee-and-static',
    title: 'Coffee & Static',
    artistId: '10000000-0000-4000-8000-000000000010',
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
    isPublished: true,
    isSample: true,
    tags: ['tape-wobble', 'portland', 'coffee-shop', 'piano-loops'],
    playCount: 1840,
    favoriteCount: 430,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000041',
        albumId: '20000000-0000-4000-8000-000000000010',
        title: 'Burnside Bridge Mist',
        trackNumber: 1,
        duration: 185,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000042',
        albumId: '20000000-0000-4000-8000-000000000010',
        title: 'Drip Coffee Routine',
        trackNumber: 2,
        duration: 170,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000043',
        albumId: '20000000-0000-4000-8000-000000000010',
        title: 'Torn Paperback Page',
        trackNumber: 3,
        duration: 195,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000044',
        albumId: '20000000-0000-4000-8000-000000000010',
        title: 'MAX Train Reflection',
        trackNumber: 4,
        duration: 160,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },

  // 11. ALTERNATIVE 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000011',
    slug: 'album-cathedrals-of-rust',
    title: 'Cathedrals of Rust',
    artistId: '10000000-0000-4000-8000-000000000011',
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
    isPublished: true,
    isSample: true,
    tags: ['shoegaze', 'wall-of-sound', 'fuzz', 'manchester'],
    playCount: 2650,
    favoriteCount: 580,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000045',
        albumId: '20000000-0000-4000-8000-000000000011',
        title: 'Iron Spire Collapse',
        trackNumber: 1,
        duration: 255,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000046',
        albumId: '20000000-0000-4000-8000-000000000011',
        title: 'Sulphur Sky Gaze',
        trackNumber: 2,
        duration: 278,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000047',
        albumId: '20000000-0000-4000-8000-000000000011',
        title: 'Velvet Distortion',
        trackNumber: 3,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000048',
        albumId: '20000000-0000-4000-8000-000000000011',
        title: 'Echoes in Abandoned Warehouses',
        trackNumber: 4,
        duration: 240,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000049',
        albumId: '20000000-0000-4000-8000-000000000011',
        title: 'Cathedrals (Outro)',
        trackNumber: 5,
        duration: 220,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },

  // 12. ALTERNATIVE 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000012',
    slug: 'album-static-and-wildflowers',
    title: 'Static & Wildflowers',
    artistId: '10000000-0000-4000-8000-000000000012',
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
    isPublished: true,
    isSample: true,
    tags: ['chamber-pop', 'warm-strings', 'bittersweet', 'austin-music'],
    playCount: 1390,
    favoriteCount: 310,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000050',
        albumId: '20000000-0000-4000-8000-000000000012',
        title: 'Morning Bloom Petals',
        trackNumber: 1,
        duration: 212,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000051',
        albumId: '20000000-0000-4000-8000-000000000012',
        title: 'Dust on the Lens',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000052',
        albumId: '20000000-0000-4000-8000-000000000012',
        title: 'Prairie Wind Hymnal',
        trackNumber: 3,
        duration: 260,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000053',
        albumId: '20000000-0000-4000-8000-000000000012',
        title: 'Sundown in Marfa',
        trackNumber: 4,
        duration: 230,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },

  // 13. FOLK 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000013',
    slug: 'album-pine-needle-solitude',
    title: 'Pine Needle Solitude',
    artistId: '10000000-0000-4000-8000-000000000013',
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
    isPublished: true,
    isSample: true,
    tags: ['fingerpicking', 'harmonium', 'cabin-recordings', 'norwegian-folk'],
    playCount: 1780,
    favoriteCount: 460,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000054',
        albumId: '20000000-0000-4000-8000-000000000013',
        title: 'Birch Bark Kindling',
        trackNumber: 1,
        duration: 220,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000055',
        albumId: '20000000-0000-4000-8000-000000000013',
        title: 'Cabin Chimney Smoke',
        trackNumber: 2,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000056',
        albumId: '20000000-0000-4000-8000-000000000013',
        title: 'Mossy Ridge Path',
        trackNumber: 3,
        duration: 205,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000057',
        albumId: '20000000-0000-4000-8000-000000000013',
        title: 'Winter Solstice Lullaby',
        trackNumber: 4,
        duration: 280,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      }
    ]
  },

  // 14. FOLK 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000014',
    slug: 'album-lanterns-bitter-creek',
    title: 'Lanterns Over Bitter Creek',
    artistId: '10000000-0000-4000-8000-000000000014',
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
    isPublished: true,
    isSample: true,
    tags: ['banjo', 'pedal-steel', 'desert-folk', 'santa-fe'],
    playCount: 1210,
    favoriteCount: 290,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000058',
        albumId: '20000000-0000-4000-8000-000000000014',
        title: 'Red Rock Canyon Dust',
        trackNumber: 1,
        duration: 235,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000059',
        albumId: '20000000-0000-4000-8000-000000000014',
        title: 'Lantern by the Arroyo',
        trackNumber: 2,
        duration: 250,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000060',
        albumId: '20000000-0000-4000-8000-000000000014',
        title: 'Silver Dollar Solitude',
        trackNumber: 3,
        duration: 218,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000061',
        albumId: '20000000-0000-4000-8000-000000000014',
        title: 'Distant Mesa Stars',
        trackNumber: 4,
        duration: 275,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000062',
        albumId: '20000000-0000-4000-8000-000000000014',
        title: 'Bitter Creek Crossing',
        trackNumber: 5,
        duration: 210,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },

  // 15. EXPERIMENTAL 1 (original)
  {
    id: '20000000-0000-4000-8000-000000000015',
    slug: 'album-abandoned-satellite',
    title: 'Tape Loops for an Abandoned Satellite',
    artistId: '10000000-0000-4000-8000-000000000015',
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
    isPublished: true,
    isSample: true,
    tags: ['tape-decay', 'space-drone', 'sound-art', 'electroacoustic'],
    playCount: 1950,
    favoriteCount: 480,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000063',
        albumId: '20000000-0000-4000-8000-000000000015',
        title: 'Telemetry Beacon 04',
        trackNumber: 1,
        duration: 410,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000064',
        albumId: '20000000-0000-4000-8000-000000000015',
        title: 'Decaying Magnetic Oxide',
        trackNumber: 2,
        duration: 380,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000065',
        albumId: '20000000-0000-4000-8000-000000000015',
        title: 'Geostationary Graveyard Orbit',
        trackNumber: 3,
        duration: 460,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000066',
        albumId: '20000000-0000-4000-8000-000000000015',
        title: 'Solar Wind Interference',
        trackNumber: 4,
        duration: 335,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },

  // 16. EXPERIMENTAL 2 (original)
  {
    id: '20000000-0000-4000-8000-000000000016',
    slug: 'album-dissolving-frequency',
    title: 'Dissolving Frequency',
    artistId: '10000000-0000-4000-8000-000000000016',
    artistName: 'Vapor Dilation',
    coverUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-03-31',
    genre: 'Experimental',
    secondaryGenres: ['Noise', 'Glitch', 'Industrial'],
    moods: ['Energetic', 'Atmospheric', 'Melancholic'],
    description: 'Prepared piano wired into analog distortion pedals, broken clockwork mechanisms, and granulated radio sweeps colliding in rhythmic waves.',
    editorialNote: 'Raw, abrasive, yet astonishingly graceful. A collision between classical acoustic preparation and modern noise architecture.',
    price: 9.5,
    vinylPrice: 29.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['prepared-piano', 'glitch', 'analog-noise', 'brooklyn-experimental'],
    playCount: 1120,
    favoriteCount: 270,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000067',
        albumId: '20000000-0000-4000-8000-000000000016',
        title: 'Hammer on Copper Wire',
        trackNumber: 1,
        duration: 290,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000068',
        albumId: '20000000-0000-4000-8000-000000000016',
        title: 'Clockwork Detonation',
        trackNumber: 2,
        duration: 315,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000069',
        albumId: '20000000-0000-4000-8000-000000000016',
        title: 'Spectral Granulation',
        trackNumber: 3,
        duration: 360,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000070',
        albumId: '20000000-0000-4000-8000-000000000016',
        title: 'Frequency Dissolve into Ash',
        trackNumber: 4,
        duration: 340,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      }
    ]
  },

  // 17. AMBIENT 3 (Sora & The Drift)
  {
    id: '20000000-0000-4000-8000-000000000017',
    slug: 'album-paper-lantern-reverie',
    title: 'Paper Lantern Reverie',
    artistId: '10000000-0000-4000-8000-000000000001',
    artistName: 'Sora & The Drift',
    coverUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-09-12',
    genre: 'Ambient',
    secondaryGenres: ['Electronic'],
    moods: ['Calm', 'Dreamy'],
    description: 'Late-autumn analog bell harmonics and softly detuned tape delays recorded during a typhoon week in Yanaka.',
    editorialNote: 'A warm companion piece to Resonance in Grey, shimmering with delicate harmonic overtones.',
    price: 7.0,
    cassettePrice: 13.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['tape-delay', 'yanaka', 'warm-ambient', 'sleep-music'],
    playCount: 1150,
    favoriteCount: 295,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000071',
        albumId: '20000000-0000-4000-8000-000000000017',
        title: 'Lantern Glow on Wet Stone',
        trackNumber: 1,
        duration: 305,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000072',
        albumId: '20000000-0000-4000-8000-000000000017',
        title: 'Cedar Eaves',
        trackNumber: 2,
        duration: 278,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000073',
        albumId: '20000000-0000-4000-8000-000000000017',
        title: 'Zero Hour Crossing',
        trackNumber: 3,
        duration: 364,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 18. AMBIENT 4 (Karelian Woods)
  {
    id: '20000000-0000-4000-8000-000000000018',
    slug: 'album-permafrost-hymns',
    title: 'Permafrost Hymns',
    artistId: '10000000-0000-4000-8000-000000000002',
    artistName: 'Karelian Woods',
    coverUrl: 'https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-05-03',
    genre: 'Ambient',
    secondaryGenres: ['Experimental'],
    moods: ['Atmospheric', 'Focused'],
    description: 'Long-form harmonic studies generated from frozen lake ice creaks, brass singing bowls, and resonant string feedback.',
    editorialNote: 'Expansive glacial stillness that transforms any quiet room into a northern observatory.',
    price: 8.0,
    vinylPrice: 24.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['arctic', 'ice-recordings', 'singing-bowls', 'drone'],
    playCount: 870,
    favoriteCount: 210,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000074',
        albumId: '20000000-0000-4000-8000-000000000018',
        title: 'Black Ice Fracture',
        trackNumber: 1,
        duration: 412,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000075',
        albumId: '20000000-0000-4000-8000-000000000018',
        title: 'Polar Twilight',
        trackNumber: 2,
        duration: 350,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000076',
        albumId: '20000000-0000-4000-8000-000000000018',
        title: 'Whiteout Cathedral',
        trackNumber: 3,
        duration: 390,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      }
    ]
  },

  // 19. INDIE ROCK 3 (The Midnight Telegraph)
  {
    id: '20000000-0000-4000-8000-000000000019',
    slug: 'album-sodium-streetlights',
    title: 'Sodium Streetlights',
    artistId: '10000000-0000-4000-8000-000000000003',
    artistName: 'The Midnight Telegraph',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-07-19',
    genre: 'Indie Rock',
    secondaryGenres: ['Alternative'],
    moods: ['Energetic', 'Focused'],
    description: 'Taut rhythm sections, chiming Telecaster hooks, and wry storytelling captured live in a converted Bristol warehouse.',
    editorialNote: 'An essential early EP that cemented their reputation for kinetic live intensity.',
    price: 7.5,
    cassettePrice: 12.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['indie-post-punk', 'live-room', 'telecaster', 'uk-indie'],
    playCount: 1520,
    favoriteCount: 345,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000077',
        albumId: '20000000-0000-4000-8000-000000000019',
        title: 'Amber Glow on Clifton',
        trackNumber: 1,
        duration: 204,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000078',
        albumId: '20000000-0000-4000-8000-000000000019',
        title: 'Static Over the Avon',
        trackNumber: 2,
        duration: 229,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000079',
        albumId: '20000000-0000-4000-8000-000000000019',
        title: 'Night Bus Home',
        trackNumber: 3,
        duration: 248,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      }
    ]
  },

  // 20. INDIE ROCK 4 (Velvet Horizon)
  {
    id: '20000000-0000-4000-8000-000000000020',
    slug: 'album-saltwater-teleidoscope',
    title: 'Saltwater Teleidoscope',
    artistId: '10000000-0000-4000-8000-000000000004',
    artistName: 'Velvet Horizon',
    coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-04-22',
    genre: 'Indie Rock',
    secondaryGenres: ['Lo-fi'],
    moods: ['Dreamy', 'Calm'],
    description: 'Sun-bleached guitar melodies recorded on four-track cassette in a beachside shack south of Melbourne.',
    editorialNote: 'Warm, hazy, and deeply nostalgic—like finding a polaroid tucked inside a vintage paperback.',
    price: 8.0,
    cassettePrice: 14.0,
    vinylPrice: 24.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['four-track', 'sun-bleached', 'dream-pop', 'victoria'],
    playCount: 1180,
    favoriteCount: 280,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000080',
        albumId: '20000000-0000-4000-8000-000000000020',
        title: 'Surf Break Mirage',
        trackNumber: 1,
        duration: 215,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000081',
        albumId: '20000000-0000-4000-8000-000000000020',
        title: 'Tangerine Dusk',
        trackNumber: 2,
        duration: 238,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000082',
        albumId: '20000000-0000-4000-8000-000000000020',
        title: 'Pier Lights Fading',
        trackNumber: 3,
        duration: 256,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      }
    ]
  },

  // 21. ELECTRONIC 3 (Kuroshio Pulse)
  {
    id: '20000000-0000-4000-8000-000000000021',
    slug: 'album-voltage-currents',
    title: 'Voltage Currents',
    artistId: '10000000-0000-4000-8000-000000000005',
    artistName: 'Kuroshio Pulse',
    coverUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-10-08',
    genre: 'Electronic',
    secondaryGenres: ['Experimental'],
    moods: ['Energetic', 'Focused'],
    description: 'Hypnotic West-Coast synthesis arpeggios and crisp analog percussion crafted for dark warehouse sound systems.',
    editorialNote: 'Relentlessly propulsive hardware grooves with razor-sharp modular sound design.',
    price: 9.5,
    vinylPrice: 28.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['buchla', 'acid-techno', 'hardware-live', 'berlin'],
    playCount: 1940,
    favoriteCount: 425,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000083',
        albumId: '20000000-0000-4000-8000-000000000021',
        title: 'Low-Pass Horizon',
        trackNumber: 1,
        duration: 345,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000084',
        albumId: '20000000-0000-4000-8000-000000000021',
        title: 'Sine Wave Drift',
        trackNumber: 2,
        duration: 318,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000085',
        albumId: '20000000-0000-4000-8000-000000000021',
        title: 'Cathode Ray Pulse',
        trackNumber: 3,
        duration: 372,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      }
    ]
  },

  // 22. ELECTRONIC 4 (Aura Decay)
  {
    id: '20000000-0000-4000-8000-000000000022',
    slug: 'album-benthic-drift',
    title: 'Benthic Drift',
    artistId: '10000000-0000-4000-8000-000000000006',
    artistName: 'Aura Decay',
    coverUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-06-14',
    genre: 'Electronic',
    secondaryGenres: ['Ambient'],
    moods: ['Atmospheric', 'Calm', 'Focused'],
    description: 'Sub-aquatic dub chords and lush granular pads sculpted for nocturnal studio focus and deep headphone immersion.',
    editorialNote: 'A masterclass in spatial restraint and rich, enveloping sub-bass warmth.',
    price: 8.0,
    cassettePrice: 14.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['dub', 'montreal-electronic', 'sub-aquatic', 'deep-focus'],
    playCount: 1320,
    favoriteCount: 305,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000086',
        albumId: '20000000-0000-4000-8000-000000000022',
        title: 'Mariana Whisper',
        trackNumber: 1,
        duration: 368,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000087',
        albumId: '20000000-0000-4000-8000-000000000022',
        title: 'Bioluminescent Fog',
        trackNumber: 2,
        duration: 332,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000088',
        albumId: '20000000-0000-4000-8000-000000000022',
        title: 'Midnight Thermocline',
        trackNumber: 3,
        duration: 398,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      }
    ]
  },

  // 23. JAZZ 3 (Miles & The Dusk Trio)
  {
    id: '20000000-0000-4000-8000-000000000023',
    slug: 'album-rain-on-wabash',
    title: 'Rain on Wabash Ave',
    artistId: '10000000-0000-4000-8000-000000000007',
    artistName: 'Miles & The Dusk Trio',
    coverUrl: 'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2024-11-22',
    genre: 'Jazz',
    secondaryGenres: ['Lo-fi'],
    moods: ['Melancholic', 'Calm'],
    description: 'Intimate late-night trio recordings made under elevated train tracks in downtown Chicago, featuring warm upright bass and felt piano.',
    editorialNote: 'Timeless small-room acoustics with every brush stroke and breath preserved in amber.',
    price: 11.0,
    vinylPrice: 30.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['felt-piano', 'chicago', 'trio-jazz', 'late-night'],
    playCount: 2040,
    favoriteCount: 490,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000089',
        albumId: '20000000-0000-4000-8000-000000000023',
        title: 'Elevated Tracks at Midnight',
        trackNumber: 1,
        duration: 295,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000090',
        albumId: '20000000-0000-4000-8000-000000000023',
        title: 'Ballad for a Empty Booth',
        trackNumber: 2,
        duration: 334,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000091',
        albumId: '20000000-0000-4000-8000-000000000023',
        title: 'Blue Coat Blues',
        trackNumber: 3,
        duration: 270,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      }
    ]
  },

  // 24. JAZZ 4 (Astral Quarter)
  {
    id: '20000000-0000-4000-8000-000000000024',
    slug: 'album-solstice-in-peckham',
    title: 'Solstice in Peckham',
    artistId: '10000000-0000-4000-8000-000000000008',
    artistName: 'Astral Quarter',
    coverUrl: 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-08-15',
    genre: 'Jazz',
    secondaryGenres: ['Experimental'],
    moods: ['Energetic', 'Atmospheric'],
    description: 'Furious tenor sax lines intertwined with Fender Rhodes solos and Afro-Cuban percussion recorded live in South London.',
    editorialNote: 'Vibrant, spiritually uplifting, and bursting with improvisational fire.',
    price: 10.0,
    vinylPrice: 28.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['uk-jazz', 'tenor-sax', 'live-session', 'modal'],
    playCount: 1580,
    favoriteCount: 365,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000092',
        albumId: '20000000-0000-4000-8000-000000000024',
        title: 'Rye Lane Procession',
        trackNumber: 1,
        duration: 342,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000093',
        albumId: '20000000-0000-4000-8000-000000000024',
        title: 'Brass Equinox',
        trackNumber: 2,
        duration: 315,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000094',
        albumId: '20000000-0000-4000-8000-000000000024',
        title: 'Moon Over Thames',
        trackNumber: 3,
        duration: 388,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      }
    ]
  },

  // 25. LO-FI 3 (Nami Beats)
  {
    id: '20000000-0000-4000-8000-000000000025',
    slug: 'album-kamogawa-tape-sketches',
    title: 'Kamogawa Tape Sketches',
    artistId: '10000000-0000-4000-8000-000000000009',
    artistName: 'Nami Beats',
    coverUrl: 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-11-04',
    genre: 'Lo-fi',
    secondaryGenres: ['Ambient'],
    moods: ['Calm', 'Focused', 'Dreamy'],
    description: 'Early evening riverwalk recordings blended with swung boom-bap drums, kalimba plucks, and sun-warmed electric piano loops.',
    editorialNote: 'Breezy, tactile Kyoto beatmaking that brings effortless calm to any creative afternoon.',
    price: 6.0,
    cassettePrice: 13.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['kyoto', 'kalimba', 'chillhop', 'study-beats'],
    playCount: 2940,
    favoriteCount: 685,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000095',
        albumId: '20000000-0000-4000-8000-000000000025',
        title: 'Stepping Stones at Dusk',
        trackNumber: 1,
        duration: 162,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000096',
        albumId: '20000000-0000-4000-8000-000000000025',
        title: 'Bicycle Bell Echo',
        trackNumber: 2,
        duration: 154,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000097',
        albumId: '20000000-0000-4000-8000-000000000025',
        title: 'Paper Screen Shadows',
        trackNumber: 3,
        duration: 178,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      }
    ]
  },

  // 26. LO-FI 4 (Subway Ghost)
  {
    id: '20000000-0000-4000-8000-000000000026',
    slug: 'album-foghorn-lullabies',
    title: 'Foghorn Lullabies',
    artistId: '10000000-0000-4000-8000-000000000010',
    artistName: 'Subway Ghost',
    coverUrl: 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-03-19',
    genre: 'Lo-fi',
    secondaryGenres: ['Ambient'],
    moods: ['Melancholic', 'Calm'],
    description: 'Muted acoustic guitar sketches, distant river tugboat horns, and dusty cassette hiss captured along the Willamette waterfront.',
    editorialNote: 'A deeply comforting rainy-day record full of Pacific Northwest melancholy.',
    price: 5.5,
    cassettePrice: 12.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['rainy-day', 'cassette-hiss', 'acoustic-lofi', 'oregon'],
    playCount: 1410,
    favoriteCount: 340,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000098',
        albumId: '20000000-0000-4000-8000-000000000026',
        title: 'Hawthorne Drizzle',
        trackNumber: 1,
        duration: 176,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000099',
        albumId: '20000000-0000-4000-8000-000000000026',
        title: 'Secondhand Turntable',
        trackNumber: 2,
        duration: 189,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000100',
        albumId: '20000000-0000-4000-8000-000000000026',
        title: 'Steel Bridge Sleep',
        trackNumber: 3,
        duration: 168,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      }
    ]
  },

  // 27. ALTERNATIVE 3 (Paper Parachutes)
  {
    id: '20000000-0000-4000-8000-000000000027',
    slug: 'album-velvet-overcast',
    title: 'Velvet Overcast',
    artistId: '10000000-0000-4000-8000-000000000011',
    artistName: 'Paper Parachutes',
    coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2024-12-06',
    genre: 'Alternative',
    secondaryGenres: ['Indie Rock'],
    moods: ['Melancholic', 'Dreamy'],
    description: 'Shimmering reverse-reverb guitars and soaring vocal harmonies celebrating 1990s Manchester shoegaze heritage.',
    editorialNote: 'Lush, bittersweet distortion that envelops the listener like winter mist.',
    price: 9.0,
    vinylPrice: 26.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['reverse-reverb', 'shoegaze', 'dream-rock', 'uk'],
    playCount: 1620,
    favoriteCount: 375,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000101',
        albumId: '20000000-0000-4000-8000-000000000027',
        title: 'Canal Lock Haze',
        trackNumber: 1,
        duration: 244,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000102',
        albumId: '20000000-0000-4000-8000-000000000027',
        title: 'Copper Roofline',
        trackNumber: 2,
        duration: 268,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000103',
        albumId: '20000000-0000-4000-8000-000000000027',
        title: 'December Fade',
        trackNumber: 3,
        duration: 292,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      }
    ]
  },

  // 28. ALTERNATIVE 4 (Echo Bloom)
  {
    id: '20000000-0000-4000-8000-000000000028',
    slug: 'album-glasshouse-almanac',
    title: 'Glasshouse Almanac',
    artistId: '10000000-0000-4000-8000-000000000012',
    artistName: 'Echo Bloom',
    coverUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-07-02',
    genre: 'Alternative',
    secondaryGenres: ['Folk'],
    moods: ['Calm', 'Dreamy'],
    description: 'Chamber pop arrangements built from cello, vibraphone, and acoustic twelve-string guitars tracking a year inside a botanical conservatory.',
    editorialNote: 'Delicate, sunlit arrangements with crystalline storytelling.',
    price: 8.5,
    vinylPrice: 25.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['chamber-pop', 'botanical', 'vibraphone', 'indie'],
    playCount: 1190,
    favoriteCount: 270,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000104',
        albumId: '20000000-0000-4000-8000-000000000028',
        title: 'Seedling Light',
        trackNumber: 1,
        duration: 214,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000105',
        albumId: '20000000-0000-4000-8000-000000000028',
        title: 'Fern & Condensation',
        trackNumber: 2,
        duration: 236,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000106',
        albumId: '20000000-0000-4000-8000-000000000028',
        title: 'Autumn Equinox Window',
        trackNumber: 3,
        duration: 252,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      }
    ]
  },

  // 29. FOLK 3 (Rowan & The Moss)
  {
    id: '20000000-0000-4000-8000-000000000029',
    slug: 'album-northern-timber-songs',
    title: 'Northern Timber Songs',
    artistId: '10000000-0000-4000-8000-000000000013',
    artistName: 'Rowan & The Moss',
    coverUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-04-09',
    genre: 'Folk',
    secondaryGenres: ['Ambient'],
    moods: ['Calm', 'Atmospheric'],
    description: 'Spare acoustic guitar miniatures and reed-organ sighs captured on single ribbon microphone in Telemark.',
    editorialNote: 'Unadorned, luminous folk ballads steeped in northern forest silence.',
    price: 7.5,
    vinylPrice: 24.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['ribbon-mic', 'nordic', 'acoustic-folk', 'telemark'],
    playCount: 1340,
    favoriteCount: 350,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000107',
        albumId: '20000000-0000-4000-8000-000000000029',
        title: 'Spruce Needle Path',
        trackNumber: 1,
        duration: 224,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000108',
        albumId: '20000000-0000-4000-8000-000000000029',
        title: 'Frost on the Latch',
        trackNumber: 2,
        duration: 240,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000109',
        albumId: '20000000-0000-4000-8000-000000000029',
        title: 'Timberline Dusk',
        trackNumber: 3,
        duration: 265,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  },

  // 30. FOLK 4 (Canyon Hymns)
  {
    id: '20000000-0000-4000-8000-000000000030',
    slug: 'album-arroyo-starlight',
    title: 'Arroyo Starlight',
    artistId: '10000000-0000-4000-8000-000000000014',
    artistName: 'Canyon Hymns',
    coverUrl: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-09-25',
    genre: 'Folk',
    secondaryGenres: ['Indie Rock'],
    moods: ['Dreamy', 'Melancholic'],
    description: 'High-desert lap steel meditations and nylon-string ballads written along the Rio Grande gorge.',
    editorialNote: 'Sun-baked acoustic warmth balanced with haunting southwestern horizon lines.',
    price: 8.5,
    cassettePrice: 14.0,
    vinylPrice: 26.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['lap-steel', 'new-mexico', 'desert-ballads', 'americana'],
    playCount: 1050,
    favoriteCount: 260,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000110',
        albumId: '20000000-0000-4000-8000-000000000030',
        title: 'Juniper Smoke',
        trackNumber: 1,
        duration: 228,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000111',
        albumId: '20000000-0000-4000-8000-000000000030',
        title: 'Sangre de Cristo Dusk',
        trackNumber: 2,
        duration: 254,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000112',
        albumId: '20000000-0000-4000-8000-000000000030',
        title: 'Coyote Ridge Song',
        trackNumber: 3,
        duration: 241,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3'
      }
    ]
  },

  // 31. EXPERIMENTAL 3 (Null Pointer Ensemble)
  {
    id: '20000000-0000-4000-8000-000000000031',
    slug: 'album-ferrite-constellations',
    title: 'Ferrite Constellations',
    artistId: '10000000-0000-4000-8000-000000000015',
    artistName: 'Null Pointer Ensemble',
    coverUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-02-14',
    genre: 'Experimental',
    secondaryGenres: ['Ambient'],
    moods: ['Focused', 'Atmospheric'],
    description: 'Shortwave radio static, magnetic coil pickups, and slowly evolving sine-wave interferences recorded in an underground Stockholm studio.',
    editorialNote: 'Hypnotic electroacoustic minimalism that reveals new micro-textures on every listen.',
    price: 9.0,
    cassettePrice: 16.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['shortwave', 'electromagnetic', 'minimal', 'stockholm'],
    playCount: 1380,
    favoriteCount: 335,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000113',
        albumId: '20000000-0000-4000-8000-000000000031',
        title: 'Ionosphere Drift I',
        trackNumber: 1,
        duration: 392,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000114',
        albumId: '20000000-0000-4000-8000-000000000031',
        title: 'Coil Pickup Study',
        trackNumber: 2,
        duration: 348,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000115',
        albumId: '20000000-0000-4000-8000-000000000031',
        title: 'Ferrite Memory Loop',
        trackNumber: 3,
        duration: 415,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      }
    ]
  },

  // 32. EXPERIMENTAL 4 (Vapor Dilation)
  {
    id: '20000000-0000-4000-8000-000000000032',
    slug: 'album-clockwork-refraction',
    title: 'Clockwork Refraction',
    artistId: '10000000-0000-4000-8000-000000000016',
    artistName: 'Vapor Dilation',
    coverUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2025-12-01',
    genre: 'Experimental',
    secondaryGenres: ['Electronic'],
    moods: ['Energetic', 'Focused'],
    description: 'Contact-mic percussion, spring reverb explosions, and fractured synth polyrhythms sculpted in Red Hook.',
    editorialNote: 'Fearless, kinetic sound sculpture that bridges avant-garde percussion and club electricity.',
    price: 10.0,
    vinylPrice: 28.0,
    featured: false,
    isPublished: true,
    isSample: true,
    tags: ['contact-mic', 'spring-reverb', 'polyrhythm', 'brooklyn'],
    playCount: 990,
    favoriteCount: 230,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000116',
        albumId: '20000000-0000-4000-8000-000000000032',
        title: 'Spring Tank Collision',
        trackNumber: 1,
        duration: 274,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000117',
        albumId: '20000000-0000-4000-8000-000000000032',
        title: 'Brass Pendulum',
        trackNumber: 2,
        duration: 308,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000118',
        albumId: '20000000-0000-4000-8000-000000000032',
        title: 'Refracted Harmonics',
        trackNumber: 3,
        duration: 336,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
      }
    ]
  },

  // 33. AMBIENT 5 (Halcyon Harbor - Artist 17)
  {
    id: '20000000-0000-4000-8000-000000000033',
    slug: 'album-atlantic-sea-glass',
    title: 'Atlantic Sea Glass',
    artistId: '10000000-0000-4000-8000-000000000017',
    artistName: 'Halcyon Harbor',
    coverUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-04-12',
    genre: 'Ambient',
    secondaryGenres: ['Folk'],
    moods: ['Calm', 'Dreamy', 'Atmospheric'],
    description: 'Bowed vibraphone shimmering over Tagus estuary tide recordings and warm nylon-string harmonic swells.',
    editorialNote: 'Sun-dappled coastal minimalism from Lisbon that feels like salt breeze through open shutters.',
    price: 8.5,
    cassettePrice: 14.5,
    vinylPrice: 26.5,
    featured: true,
    isPublished: true,
    isSample: true,
    tags: ['vibraphone', 'lisbon', 'coastal-ambient', 'maritime'],
    playCount: 1470,
    favoriteCount: 390,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000119',
        albumId: '20000000-0000-4000-8000-000000000033',
        title: 'Alfama Morning Mist',
        trackNumber: 1,
        duration: 298,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000120',
        albumId: '20000000-0000-4000-8000-000000000033',
        title: 'Bowed Brass & Saltwater',
        trackNumber: 2,
        duration: 344,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000121',
        albumId: '20000000-0000-4000-8000-000000000033',
        title: 'Lighthouse Horizon',
        trackNumber: 3,
        duration: 312,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
      }
    ]
  },

  // 34. ELECTRONIC 5 (Glass Pendulum - Artist 18)
  {
    id: '20000000-0000-4000-8000-000000000034',
    slug: 'album-euljiro-neon-rain',
    title: 'Euljiro Neon Rain',
    artistId: '10000000-0000-4000-8000-000000000018',
    artistName: 'Glass Pendulum',
    coverUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=800&q=80',
    releaseDate: '2026-04-18',
    genre: 'Electronic',
    secondaryGenres: ['Lo-fi'],
    moods: ['Focused', 'Energetic', 'Atmospheric'],
    description: 'Crystalline FM chimes, intricate micro-sampled breakbeats, and nocturnal Seoul alley field textures.',
    editorialNote: 'Razor-sharp rhythmic precision balanced with soulful late-night Korean electronic atmosphere.',
    price: 9.5,
    cassettePrice: 15.0,
    vinylPrice: 28.0,
    featured: true,
    isPublished: true,
    isSample: true,
    tags: ['idm', 'seoul', 'fm-synthesis', 'breakbeat'],
    playCount: 2110,
    favoriteCount: 515,
    tracks: [
      {
        id: '30000000-0000-4000-8000-000000000122',
        albumId: '20000000-0000-4000-8000-000000000034',
        title: 'Euljiro Print Shop at 1AM',
        trackNumber: 1,
        duration: 264,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000123',
        albumId: '20000000-0000-4000-8000-000000000034',
        title: 'Crystalline Break',
        trackNumber: 2,
        duration: 286,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000124',
        albumId: '20000000-0000-4000-8000-000000000034',
        title: 'Subway Line 2',
        trackNumber: 3,
        duration: 245,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
      },
      {
        id: '30000000-0000-4000-8000-000000000125',
        albumId: '20000000-0000-4000-8000-000000000034',
        title: 'Namsan Fog Signal',
        trackNumber: 4,
        duration: 310,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
      }
    ]
  }
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: '50000000-0000-4000-8000-000000000001',
    artistId: '10000000-0000-4000-8000-000000000001',
    authorId: '00000000-0000-4000-8000-000000000001',
    title: 'Second Pressing of Resonance in Grey Vinyl Arriving Next Month',
    body: 'Thank you to everyone who picked up the first pressing. A small batch of 180g smoke-grey vinyl and hand-numbered cassettes will ship from Tokyo in May.',
    createdAt: '2026-04-02T10:00:00.000Z'
  },
  {
    id: '50000000-0000-4000-8000-000000000002',
    artistId: '10000000-0000-4000-8000-000000000005',
    authorId: '00000000-0000-4000-8000-000000000005',
    title: 'Modular Sunsets Live A/V Dates Announced',
    body: 'Bringing the full Buchla and Eurorack rig on the road for four intimate quadraphonic listening sessions in Berlin, Amsterdam, and Warsaw.',
    createdAt: '2026-04-10T16:30:00.000Z'
  },
  {
    id: '50000000-0000-4000-8000-000000000003',
    artistId: '10000000-0000-4000-8000-000000000009',
    authorId: '00000000-0000-4000-8000-000000000009',
    title: 'Midnight Rain Cassette Restock & Liner Notes',
    body: 'Restocked 100 clear-shell Type II cassettes dubbed in real time here in Kyoto, complete with risograph-printed J-cards.',
    createdAt: '2026-04-14T08:15:00.000Z'
  },
  {
    id: '50000000-0000-4000-8000-000000000004',
    artistId: '10000000-0000-4000-8000-000000000017',
    authorId: '00000000-0000-4000-8000-000000000017',
    title: 'Field Recording Notes from the Tagus Estuary',
    body: 'Added full track-by-track recording notes for Atlantic Sea Glass, detailing the hydrophone rigs and vibraphone miking used along Lisbon waterfronts.',
    createdAt: '2026-04-16T14:00:00.000Z'
  }
];
