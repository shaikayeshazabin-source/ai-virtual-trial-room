import Product from '../models/Product.js';
import { DEFAULT_SIZE_CHART } from '../services/sizeService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listProducts = asyncHandler(async (req, res) => {
  const { search, category, fitType, inStock, featured, sortBy = 'featured', page = 1, limit = 24 } = req.query;

  const filter = {};
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { fabric: regex }];
  }
  if (category && category !== 'All') filter.category = category;
  if (fitType && fitType !== 'All') filter.fitType = fitType;
  if (inStock === 'true') filter.inStock = true;
  if (inStock === 'false') filter.inStock = false;
  if (featured === 'true') filter.featured = true;

  const sortMap = {
    featured: { featured: -1, createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
  };
  const sort = sortMap[sortBy] || sortMap.featured;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [total, items] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort(sort).skip(skip).limit(limitNum),
  ]);

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    items,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  res.status(200).json({
    success: true,
    product,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (!payload.sizeChart || Object.keys(payload.sizeChart).length === 0) {
    payload.sizeChart = DEFAULT_SIZE_CHART;
  }
  if (!payload.colors?.length) {
    payload.colors = [{ name: 'Obsidian Black', hex: '#111114' }];
  }
  const product = await Product.create(payload);
  res.status(201).json({
    success: true,
    product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  res.status(200).json({
    success: true,
    product,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  res.status(200).json({
    success: true,
    message: 'Product deleted from catalogue.',
  });
});
