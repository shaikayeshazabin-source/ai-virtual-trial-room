import Order from '../models/Order.js';
import { createValidatedOrder } from '../services/orderService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req, res) => {
  const order = await createValidatedOrder({
    userId: req.user._id,
    items: req.body.items,
    shippingAddress: req.body.shippingAddress,
  });

  res.status(201).json({
    success: true,
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    total: orders.length,
    orders,
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view this order.');
  }
  res.status(200).json({
    success: true,
    order,
  });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this order.');
  }
  if (['shipped', 'delivered', 'cancelled'].includes(order.status)) {
    throw new ApiError(409, `Order cannot be cancelled while status is '${order.status}'.`);
  }

  order.status = 'cancelled';
  order.paymentStatus = 'refunded';
  await order.save();

  res.status(200).json({
    success: true,
    order,
  });
});
