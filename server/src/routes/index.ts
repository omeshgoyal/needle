import { Router } from 'express';
import healthRouter from './health';
import albumsRouter from './albums';
import artistsRouter from './artists';
import collectionRouter from './collection';
import wishlistRouter from './wishlist';
import discoverRouter from './discover';
import voiceRouter from './voice';
import workflowRouter from './workflow';
import authRouter from './auth';
import profilesRouter from './profiles';
import genresRouter from './genres';
import socialRouter from './social';
import cartRouter from './cart';
import ordersRouter from './orders';
import dashboardRouter from './dashboard';
import uploadsRouter from './uploads';
import applicationsRouter from './applications';
import adminRouter from './admin';
import productsRouter from './products';
import playlistsRouter from './playlists';
import notificationsRouter from './notifications';
import messagesRouter from './messages';
import engagementRouter from './engagement';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'needle-api',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      albums: '/api/albums',
      artists: '/api/artists',
      wishlist: '/api/wishlist',
      collection: '/api/collection'
    }
  });
});

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/profiles', profilesRouter);
router.use('/albums', albumsRouter);
router.use('/artists', artistsRouter);
router.use('/genres', genresRouter);
router.use('/social', socialRouter);
router.use('/collection', collectionRouter);
router.use('/wishlist', wishlistRouter);
router.use('/cart', cartRouter);
router.use('/orders', ordersRouter);
router.use('/dashboard', dashboardRouter);
router.use('/uploads', uploadsRouter);
router.use('/discover', discoverRouter);
router.use('/voice', voiceRouter);
router.use('/workflow', workflowRouter);
router.use('/applications', applicationsRouter);
router.use('/admin', adminRouter);
router.use('/products', productsRouter);
router.use('/playlists', playlistsRouter);
router.use('/notifications', notificationsRouter);
router.use('/messages', messagesRouter);
router.use('/engagement', engagementRouter);

export default router;
