import { Router } from 'express';
import Division from '../../Models/Division.js';
import Package from '../../Models/Package.js';

const router = Router();

// Public: numbers for the Home page stats bar
router.get('/', async (_req, res, next) => {
  try {
    const [agg] = await Division.aggregate([
      { $match: { isPublished: true } },
      {
        $group: {
          _id: null,
          divisions: { $sum: 1 },
          places: { $sum: { $size: { $ifNull: ['$touristSpots', []] } } },
          restaurants: { $sum: { $size: { $ifNull: ['$restaurants', []] } } },
        },
      },
    ]);
    const packages = await Package.countDocuments({ isActive: true });
    res.json({
      success: true,
      message: 'Success',
      data: {
        publishedDivisions: agg?.divisions ?? 0,
        places: agg?.places ?? 0,
        restaurants: agg?.restaurants ?? 0,
        packages,
      },
    });
  } catch (e) {
    next(e);
  }
});

export default router;
