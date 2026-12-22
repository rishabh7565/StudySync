import { getDashboardSummary } from '../services/dashboardService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardSummary(req.user._id);
  res.json({
    success: true,
    data,
  });
});
