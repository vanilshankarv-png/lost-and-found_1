const express = require('express');
const { body, query } = require('express-validator');
const protect = require('../middleware/auth');
const {
  createItem,
  listItems,
  getItem,
  searchItems,
  getMyItems,
  updateItem,
  deleteItem,
  resolveItem,
} = require('../controllers/itemController');

const router = express.Router();

const itemFields = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('type').isIn(['lost', 'found']).withMessage('Type must be lost or found'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('date').optional().isISO8601().withMessage('Date must be valid'),
  body('imageUrl').optional({ checkFalsy: true }).isURL().withMessage('Image URL must be valid'),
  body('status').optional().isIn(['open', 'claimed', 'resolved']).withMessage('Invalid item status'),
];

const updateItemFields = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('type').optional().isIn(['lost', 'found']).withMessage('Type must be lost or found'),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
  body('location').optional().trim().notEmpty().withMessage('Location cannot be empty'),
  body('date').optional().isISO8601().withMessage('Date must be valid'),
  body('imageUrl').optional({ checkFalsy: true }).isURL().withMessage('Image URL must be valid'),
  body('status').optional().isIn(['open', 'claimed', 'resolved']).withMessage('Invalid item status'),
];

router.post('/', protect, itemFields, createItem);
router.get(
  '/',
  protect,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('type').optional().isIn(['lost', 'found']).withMessage('Type must be lost or found'),
    query('status').optional().isIn(['open', 'claimed', 'resolved']).withMessage('Invalid item status'),
  ],
  listItems
);
router.get(
  '/search',
  protect,
  [
    query('q').notEmpty().withMessage('Search query q is required'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  ],
  searchItems
);
router.get(
  '/mine',
  protect,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  ],
  getMyItems
);
router.get('/:id', protect, getItem);
router.patch('/:id/resolved', protect, resolveItem);
router.put('/:id', protect, updateItemFields, updateItem);
router.delete('/:id', protect, deleteItem);

module.exports = router;
