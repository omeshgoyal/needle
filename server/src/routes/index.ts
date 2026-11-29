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

const router = Router();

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

export default router;
