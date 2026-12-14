import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
  res.status(200).json({
    success: true,
    products: wishlist?.products || [],
  });
});

export const toggleWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
    return res.status(200).json({
      success: true,
      action: 'added',
      products: wishlist.products,
    });
  }

  const idx = wishlist.products.findIndex((id) => String(id) === productId);
  let action;
  if (idx > -1) {
    wishlist.products.splice(idx, 1);
    action = 'removed';
  } else {
    wishlist.products.push(productId);
    action = 'added';
  }
  await wishlist.save();
  await wishlist.populate('products');

  res.status(200).json({
    success: true,
    action,
    products: wishlist.products,
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (wishlist) {
    wishlist.products = wishlist.products.filter((id) => String(id) !== req.params.productId);
    await wishlist.save();
  }
  res.status(200).json({
    success: true,
    message: 'Item removed from wishlist.',
  });
});
