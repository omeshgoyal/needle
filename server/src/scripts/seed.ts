import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { INITIAL_ALBUMS, INITIAL_ARTISTS, INITIAL_GENRES } from '../data/albums';

async function seedDatabase(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.log('----------------------------------------------------------------');
    console.log('Needle Supabase Seed: Skipping (missing environment variables).');
    console.log('To seed your Supabase project, set:');
    console.log('  SUPABASE_URL=https://<your-project-ref>.supabase.co');
    console.log('  SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>');
    console.log('Then run: npx tsx src/scripts/seed.ts');
    console.log('Or run supabase/seed.sql directly in the Supabase SQL Editor.');
    console.log('----------------------------------------------------------------');
    process.exit(0);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  console.log('Starting Needle sample catalogue seed...');

  // 1. Genres (8)
  const genreRows = INITIAL_GENRES.map((g) => ({
    id: g.id,
    name: g.name,
    slug: g.slug,
    description: g.description
  }));

  const { error: genresError } = await supabase
    .from('genres')
    .upsert(genreRows, { onConflict: 'id' });
  if (genresError) {
    throw new Error(`Failed to upsert genres: ${genresError.message}`);
  }
  console.log(`✓ Seeded ${genreRows.length} genres`);

  // 2. Artists (18)
  const artistRows = INITIAL_ARTISTS.map((a) => ({
    id: a.id,
    owner_id: a.ownerId ?? null,
    slug: a.slug ?? a.id,
    name: a.name,
    bio: a.bio,
    location: a.location,
    avatar_url: a.avatarUrl,
    header_url: a.headerUrl ?? null,
    social_links: a.links ?? {},
    genres: a.genres,
    is_sample: a.isSample ?? true
  }));

  const { error: artistsError } = await supabase
    .from('artists')
    .upsert(artistRows, { onConflict: 'id' });
  if (artistsError) {
    throw new Error(`Failed to upsert artists: ${artistsError.message}`);
  }
  console.log(`✓ Seeded ${artistRows.length} sample artists`);

  // 3. Albums (34)
  const albumRows = INITIAL_ALBUMS.map((al) => ({
    id: al.id,
    artist_id: al.artistId,
    slug: al.slug ?? al.id,
    title: al.title,
    description: al.description,
    editorial_note: al.editorialNote,
    cover_url: al.coverUrl,
    release_date: al.releaseDate,
    price: al.price,
    cassette_price: al.cassettePrice ?? null,
    vinyl_price: al.vinylPrice ?? null,
    moods: al.moods,
    tags: al.tags,
    is_published: al.isPublished ?? true,
    is_featured: al.featured ?? false,
    is_sample: al.isSample ?? true,
    play_count: al.playCount ?? 0,
    favorite_count: al.favoriteCount ?? 0
  }));

  const { error: albumsError } = await supabase
    .from('albums')
    .upsert(albumRows, { onConflict: 'id' });
  if (albumsError) {
    throw new Error(`Failed to upsert albums: ${albumsError.message}`);
  }
  console.log(`✓ Seeded ${albumRows.length} sample albums`);

  // 4. Album Genres junction
  const genreByName = new Map(
    INITIAL_GENRES.map((g) => [g.name.toLowerCase(), g.id])
  );
  const albumGenreRows: Array<{
    album_id: string;
    genre_id: string;
    is_primary: boolean;
  }> = [];

  for (const album of INITIAL_ALBUMS) {
    const seenGenreIds = new Set<string>();
    const primaryGenreId = genreByName.get(album.genre.toLowerCase());
    if (primaryGenreId) {
      seenGenreIds.add(primaryGenreId);
      albumGenreRows.push({
        album_id: album.id,
        genre_id: primaryGenreId,
        is_primary: true
      });
    }

    for (const secondary of album.secondaryGenres || []) {
      const secondaryGenreId = genreByName.get(secondary.toLowerCase());
      if (secondaryGenreId && !seenGenreIds.has(secondaryGenreId)) {
        seenGenreIds.add(secondaryGenreId);
        albumGenreRows.push({
          album_id: album.id,
          genre_id: secondaryGenreId,
          is_primary: false
        });
      }
    }
  }

  const { error: albumGenresError } = await supabase
    .from('album_genres')
    .upsert(albumGenreRows, { onConflict: 'album_id,genre_id' });
  if (albumGenresError) {
    throw new Error(`Failed to upsert album_genres: ${albumGenresError.message}`);
  }
  console.log(`✓ Seeded ${albumGenreRows.length} album_genres links`);

  // 5. Tracks
  const trackRows = INITIAL_ALBUMS.flatMap((album) =>
    album.tracks.map((t) => ({
      id: t.id,
      album_id: album.id,
      title: t.title,
      track_number: t.trackNumber,
      duration_seconds: t.duration,
      audio_url: t.audioUrl,
      preview_url: t.previewUrl ?? t.audioUrl,
      play_count: t.playCount ?? 0
    }))
  );

  const { error: tracksError } = await supabase
    .from('tracks')
    .upsert(trackRows, { onConflict: 'id' });
  if (tracksError) {
    throw new Error(`Failed to upsert tracks: ${tracksError.message}`);
  }
  console.log(`✓ Seeded ${trackRows.length} tracks`);

  console.log('Needle sample catalogue seed completed successfully.');
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
