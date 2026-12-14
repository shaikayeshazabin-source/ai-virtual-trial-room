import Measurement from '../models/Measurement.js';
import Product from '../models/Product.js';
import { buildOutfitRecommendations } from '../services/outfitService.js';
import { recommendSizeForProduct } from '../services/sizeService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const recommendSize = asyncHandler(async (req, res) => {
  const { productId, ...overrides } = req.body;
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const measurement = req.user ? await Measurement.findOne({ user: req.user._id }) : null;
  const recommendation = recommendSizeForProduct(product, measurement, overrides);

  res.status(200).json({
    success: true,
    recommendation,
  });
});

export const recommendSizeByProductParam = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const measurement = req.user ? await Measurement.findOne({ user: req.user._id }) : null;
  const recommendation = recommendSizeForProduct(product, measurement);

  res.status(200).json({
    success: true,
    recommendation,
  });
});

export const recommendOutfits = asyncHandler(async (req, res) => {
  const products = await Product.find({ inStock: true });
  if (products.length < 2) {
    throw new ApiError(422, 'Insufficient in-stock products to compose outfit recommendations.');
  }

  const measurement = req.user ? await Measurement.findOne({ user: req.user._id }) : null;
  const outfits = buildOutfitRecommendations({
    products,
    measurement,
    user: req.user,
    ...req.body,
  });

  if (outfits.length === 0) {
    throw new ApiError(404, 'No outfits matched your budget or product anchor criteria.');
  }

  res.status(200).json({
    success: true,
    bodyShape: measurement?.bodyShape || null,
    outfits,
  });
});
