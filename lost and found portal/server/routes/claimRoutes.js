const express = require('express');
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const {
  createClaimForItem,
  createClaim,
  listClaims,
  getClaim,
  updateClaim,
  deleteClaim,
} = require('../controllers/claimController');

const router = express.Router();

router.post(
  '/items/:id/claim',
  protect,
  [
    body('message').trim().notEmpty().withMessage('Claim message is required'),
  ],
  createClaimForItem
);

router.post(
  '/claims',
  protect,
  [
    body('item').notEmpty().withMessage('Item is required'),
    body('message').trim().notEmpty().withMessage('Claim message is required'),
  ],
  createClaim
);

router.get('/claims', protect, listClaims);
router.get('/claims/:id', protect, getClaim);
router.put(
  '/claims/:id',
  protect,
  [
    body('message').optional().trim().notEmpty().withMessage('Message cannot be empty'),
    body('status').optional().isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
  ],
  updateClaim
);
router.delete('/claims/:id', protect, deleteClaim);

module.exports = router;
