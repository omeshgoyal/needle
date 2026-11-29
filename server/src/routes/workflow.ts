import { Router, Request, Response } from 'express';
import { executeDiscoveryWorkflow } from '../services/workflow';
import { WorkflowDiscoverRequest, Mood } from '../types';

const router = Router();

const VALID_MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric'
];

// POST /api/workflow/discover
router.post('/discover', async (req: Request, res: Response) => {
  try {
    const { mood, genre, userContext, excludedAlbumIds } = req.body;

    if (!mood || !VALID_MOODS.includes(mood)) {
      return res.status(400).json({
        success: false,
        error: `Invalid or missing mood. Must be one of: ${VALID_MOODS.join(', ')}`
      });
    }

    const workflowRequest: WorkflowDiscoverRequest = {
      mood,
      genre: typeof genre === 'string' ? (genre as any) : undefined,
      userContext: typeof userContext === 'string' ? userContext : undefined,
      excludedAlbumIds: Array.isArray(excludedAlbumIds) ? excludedAlbumIds : []
    };

    const workflowResult = await executeDiscoveryWorkflow(workflowRequest);

    res.json({
      success: true,
      data: workflowResult
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Render Workflow discovery pipeline failed'
    });
  }
});

export default router;
