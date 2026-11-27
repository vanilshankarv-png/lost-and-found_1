const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Claim = require('../models/Claim');
const Item = require('../models/Item');

const getPagination = (req) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);

  return { page, limit, skip: (page - 1) * limit };
};

const buildPaginatedResponse = (data, page, limit, total) => ({
  success: true,
  data,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const populateClaim = async (claim) => {
  return claim.populate([
    { path: 'item', populate: { path: 'postedBy', select: 'name email' } },
    { path: 'claimant', select: 'name email' },
  ]);
};

const sameUser = (left, right) => {
  if (!left || !right) return false;
  return left.toString() === right.toString();
};

const createClaimForItem = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    const itemId = req.params.id;
    if (!mongoose.isValidObjectId(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    if (item.status === 'resolved') {
      return res.status(400).json({ success: false, message: 'This item has been resolved' });
    }
    if (sameUser(item.postedBy, req.user.id)) {
      return res.status(400).json({ success: false, message: 'You cannot claim your own item' });
    }

    const existingClaim = await Claim.findOne({ item: item._id, claimant: req.user.id });
    if (existingClaim) {
      return res.status(400).json({ success: false, message: 'You have already claimed this item' });
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user.id,
      message: req.body.message.trim(),
    });

    if (item.status === 'open') {
      item.status = 'claimed';
      await item.save();
    }

    const populatedClaim = await populateClaim(claim);
    return res.status(201).json({ success: true, data: populatedClaim });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createClaim = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    const { item: itemId, message } = req.body;

    if (!mongoose.isValidObjectId(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }
    if (item.status === 'resolved') {
      return res.status(400).json({ success: false, message: 'This item has been resolved' });
    }
    if (sameUser(item.postedBy, req.user.id)) {
      return res.status(400).json({ success: false, message: 'You cannot claim your own item' });
    }

    const existingClaim = await Claim.findOne({ item: item._id, claimant: req.user.id });
    if (existingClaim) {
      return res.status(400).json({ success: false, message: 'You have already claimed this item' });
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user.id,
      message: message.trim(),
    });

    if (item.status === 'open') {
      item.status = 'claimed';
      await item.save();
    }

    const populatedClaim = await populateClaim(claim);
    return res.status(201).json({ success: true, data: populatedClaim });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const listClaims = async (req, res) => {
  const { page, limit, skip } = getPagination(req);

  try {
    const itemIds = await Item.find({ postedBy: req.user.id }).distinct('_id');
    const query = {
      $or: [{ claimant: req.user.id }, { item: { $in: itemIds } }],
    };

    const [claims, total] = await Promise.all([
      Claim.find(query)
        .populate([
          { path: 'item', populate: { path: 'postedBy', select: 'name email' } },
          { path: 'claimant', select: 'name email' },
        ])
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Claim.countDocuments(query),
    ]);

    return res.status(200).json(buildPaginatedResponse(claims, page, limit, total));
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getClaim = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid claim id' });
    }

    const claim = await Claim.findById(req.params.id).populate([
      { path: 'item', populate: { path: 'postedBy', select: 'name email' } },
      { path: 'claimant', select: 'name email' },
    ]);

    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const isClaimant = sameUser(claim.claimant?._id || claim.claimant, req.user.id);
    const isOwner = sameUser(claim.item?.postedBy?._id || claim.item?.postedBy, req.user.id);

    if (!isClaimant && !isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this claim' });
    }

    return res.status(200).json({ success: true, data: claim });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateClaim = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid claim id' });
    }

    const claim = await Claim.findById(req.params.id).populate({
      path: 'item',
      populate: { path: 'postedBy', select: 'name email' },
    });

    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const isClaimant = sameUser(claim.claimant, req.user.id);
    const isOwner = sameUser(claim.item?.postedBy, req.user.id);

    if (isClaimant && claim.status === 'pending' && req.body.message) {
      claim.message = req.body.message.trim();
      await claim.save();
      const populatedClaim = await populateClaim(claim);
      return res.status(200).json({ success: true, data: populatedClaim });
    }

    if (isOwner && req.body.status && ['approved', 'rejected'].includes(req.body.status)) {
      claim.status = req.body.status;
      await claim.save();

      if (req.body.status === 'approved') {
        await Claim.updateMany(
          { item: claim.item._id, _id: { $ne: claim._id }, status: 'pending' },
          { $set: { status: 'rejected' } }
        );

        const item = await Item.findById(claim.item._id);
        if (item && item.status !== 'resolved') {
          item.status = 'claimed';
          await item.save();
        }
      }

      const populatedClaim = await populateClaim(claim);
      return res.status(200).json({ success: true, data: populatedClaim });
    }

    return res.status(403).json({ success: false, message: 'Not authorized to update this claim' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteClaim = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid claim id' });
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    if (!sameUser(claim.claimant, req.user.id)) {
      return res.status(403).json({ success: false, message: 'Only the claimant can delete this claim' });
    }

    await claim.deleteOne();
    return res.status(200).json({ success: true, message: 'Claim deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createClaimForItem,
  createClaim,
  listClaims,
  getClaim,
  updateClaim,
  deleteClaim,
};
