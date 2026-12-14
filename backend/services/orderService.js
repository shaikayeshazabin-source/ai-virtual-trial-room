import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';

export async function createValidatedOrder({ userId, items, shippingAddress }) {
  const orderItems = [];
  let subtotal = 0;

  for (const reqItem of items) {
    const product = await Product.findById(reqItem.productId);
    if (!product) {
      throw new ApiError(404, `Product ${reqItem.productId} not found.`);
    }
    if (!product.inStock || product.stockQuantity < reqItem.quantity) {
      throw new ApiError(
        409,
        `Insufficient stock for '${product.name}'. Available: ${product.stockQuantity}.`
      );
    }
    if (!product.sizes.includes(reqItem.size)) {
      throw new ApiError(422, `Size '${reqItem.size}' is not available for '${product.name}'.`);
    }

    subtotal += product.price * reqItem.quantity;
    orderItems.push({
      product: product._id,
      name: product.name,
      brand: product.brand,
      price: product.price,
      size: reqItem.size,
      color: reqItem.color,
      quantity: reqItem.quantity,
      imageUrl: product.imageUrl,
    });

    product.stockQuantity -= reqItem.quantity;
    if (product.stockQuantity <= 0) {
      product.stockQuantity = 0;
      product.inStock = false;
    }
    await product.save();
  }

  subtotal = Number(subtotal.toFixed(2));
  const shippingFee = subtotal >= 250 ? 0 : 18;
  const totalAmount = Number((subtotal + shippingFee).toFixed(2));
  const orderNumber = `AVR-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  return Order.create({
    orderNumber,
    user: userId,
    items: orderItems,
    subtotal,
    shippingFee,
    totalAmount,
    shippingAddress,
    paymentStatus: 'paid',
    status: 'processing',
  });
}
