const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Item = require('../models/Item');
const Claim = require('../models/Claim');

const getPagination = (req) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);

  return { page, limit, skip: (page - 1) * limit };
};

const buildPaginatedResponse = (items, page, limit, total) => ({
  success: true,
  data: items,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const getItemById = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    return { error: 'Invalid item id' };
  }

  const item = await Item.findById(id).populate('postedBy', 'name email');
  return { item };
};

const createItem = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    const item = await Item.create({ ...req.body, postedBy: req.user.id });
    const populatedItem = await item.populate('postedBy', 'name email');

    return res.status(201).json({ success: true, data: populatedItem });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const listItems = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { page, limit, skip } = getPagination(req);
  const filters = {};

  if (['lost', 'found'].includes(req.query.type)) filters.type = req.query.type;
  if (req.query.category) filters.category = req.query.category;
  if (['open', 'claimed', 'resolved'].includes(req.query.status)) filters.status = req.query.status;

  try {
    const [items, total] = await Promise.all([
      Item.find(filters)
        .populate('postedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Item.countDocuments(filters),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getItem = async (req, res) => {
  try {
    const result = await getItemById(req.params.id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    if (!result.item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    return res.status(200).json({ success: true, data: result.item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const searchItems = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!q) {
    return res.status(400).json({ success: false, message: 'Search query q is required' });
  }

  const { page, limit, skip } = getPagination(req);

  try {
    const query = {
      $text: { $search: q },
    };

    const [items, total] = await Promise.all([
      Item.find(query)
        .populate('postedBy', 'name email')
        .sort({ score: { $meta: 'textScore' } })
        .skip(skip)
        .limit(limit),
      Item.countDocuments(query),
    ]);

    return res.status(200).json(buildPaginatedResponse(items, page, limit, total));
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getMyItems = async (req, res) => {
  const { page, limit, skip } = getPagination(req);

  try {
    const [items, total] = await Promise.all([
      Item.find({ postedBy: req.user.id })
        .populate('postedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Item.countDocuments({ postedBy: req.user.id }),
    ]);

    return res.status(200).json(buildPaginatedResponse(items, page, limit, total));
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateItem = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    const result = await getItemById(req.params.id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    if (!result.item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    if (result.item.postedBy._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this item' });
    }

    const allowedFields = ['title', 'description', 'type', 'category', 'location', 'date', 'imageUrl', 'status'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) result.item[field] = req.body[field];
    });

    const updatedItem = await result.item.save();
    const populatedItem = await updatedItem.populate('postedBy', 'name email');
    return res.status(200).json({ success: true, data: populatedItem });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    const result = await getItemById(req.params.id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    if (!result.item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    if (result.item.postedBy._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this item' });
    }

    await Claim.deleteMany({ item: result.item._id });
    await result.item.deleteOne();
    return res.status(200).json({ success: true, message: 'Item deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const resolveItem = async (req, res) => {
  try {
    const result = await getItemById(req.params.id);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    if (!result.item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    if (result.item.postedBy._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to resolve this item' });
    }
    if (result.item.status === 'resolved') {
      return res.status(400).json({ success: false, message: 'Item is already resolved' });
    }

    result.item.status = 'resolved';
    const updatedItem = await result.item.save();
    const populatedItem = await updatedItem.populate('postedBy', 'name email');

    return res.status(200).json({ success: true, data: populatedItem });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createItem,
  listItems,
  getItem,
  searchItems,
  getMyItems,
  updateItem,
  deleteItem,
  resolveItem,
};
