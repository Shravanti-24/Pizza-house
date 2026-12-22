import { env } from '../config/env.js';
import { ensureDemoUser } from '../services/demo.service.js';
import { signAuthToken } from '../utils/jwt.js';
import { setAuthCookie } from '../utils/cookies.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
  };
}

// GET /api/demo/status
export const demoStatus = (req, res) => {
  res.status(200).json({ success: true, data: { enabled: env.demoMode } });
};

// POST /api/demo/login  { role: 'customer' | 'admin' }
export const demoLogin = asyncHandler(async (req, res) => {
  if (!env.demoMode) {
    throw ApiError.notFound('Demo accounts are not enabled on this server');
  }

  const user = await ensureDemoUser(req.body.role);
  setAuthCookie(res, signAuthToken(user));

  res.status(200).json({
    success: true,
    message: 'Signed in to the demo account',
    data: { user: publicUser(user) },
  });
});
