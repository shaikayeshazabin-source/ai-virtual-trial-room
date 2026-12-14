import Order from '../models/Order.js';
import Product from '../models/Product.js';
import TryOnSession from '../models/TryOnSession.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [totalUsers, totalProducts, inStockProducts, totalTryOns, totalOrders, revenueAgg] =
    await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Product.countDocuments({ inStock: true }),
      TryOnSession.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
    ]);

  const totalRevenue = Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2));

  res.status(200).json({
    success: true,
    analytics: {
      totalUsers,
      totalProducts,
      inStockProducts,
      totalTryOns,
      totalOrders,
      totalRevenue,
    },
  });
});

export const listAllUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    total: users.length,
    users: users.map((u) => u.toSafeJSON()),
  });
});

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (req.body.role !== undefined) user.role = req.body.role;
  if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    user: user.toSafeJSON(),
  });
});

export const listAllOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find()
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    total: orders.length,
    orders,
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  order.status = req.body.status;
  if (order.status === 'cancelled') {
    order.paymentStatus = 'refunded';
  }
  await order.save();

  res.status(200).json({
    success: true,
    order,
  });
});
