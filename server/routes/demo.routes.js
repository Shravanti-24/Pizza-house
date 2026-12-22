import { Router } from 'express';
import { body } from 'express-validator';
import { demoStatus, demoLogin } from '../controllers/demo.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { DEMO_ACCOUNT_TYPES } from '../services/demo.service.js';

const router = Router();

const demoLoginValidators = [
  body('role')
    .isIn(DEMO_ACCOUNT_TYPES)
    .withMessage(`role must be one of: ${DEMO_ACCOUNT_TYPES.join(', ')}`),
];

router.get('/status', demoStatus);
router.post('/login', authLimiter, demoLoginValidators, validate, demoLogin);

export default router;
