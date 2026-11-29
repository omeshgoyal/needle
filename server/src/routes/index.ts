import { Router } from 'express';
import healthRouter from './health';
import albumsRouter from './albums';
import artistsRouter from './artists';
import collectionRouter from './collection';
import wishlistRouter from './wishlist';
import discoverRouter from './discover';
import voiceRouter from './voice';
import workflowRouter from './workflow';

const router = Router();

router.use('/health', healthRouter);
router.use('/albums', albumsRouter);
router.use('/artists', artistsRouter);
router.use('/collection', collectionRouter);
router.use('/wishlist', wishlistRouter);
router.use('/discover', discoverRouter);
router.use('/voice', voiceRouter);
router.use('/workflow', workflowRouter);

export default router;
