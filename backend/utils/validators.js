import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid MongoDB ObjectId');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  location: z.string().trim().max(120).optional(),
  stylePreferences: z.array(z.string().trim()).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(128),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  location: z.string().trim().max(120).optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  stylePreferences: z.array(z.string().trim()).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const colorOptionSchema = z.object({
  name: z.string().trim().min(1).max(64),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color hex must be #RRGGBB'),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(180),
  brand: z.string().trim().min(2).max(120),
  category: z.enum(['Dresses', 'Outerwear', 'Tops', 'Tailoring', 'Trousers']),
  garmentType: z
    .enum(['blazer', 'dress', 'trench', 'knit', 'shirt', 'jacket', 'trousers'])
    .default('blazer'),
  price: z.number().positive(),
  originalPrice: z.number().positive().nullable().optional(),
  badge: z.string().max(64).nullable().optional(),
  fitType: z.enum(['Slim', 'Regular', 'Relaxed']).default('Regular'),
  fabric: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5),
  sizes: z.array(z.string()).min(1).default(['XS', 'S', 'M', 'L', 'XL']),
  colors: z.array(colorOptionSchema).optional(),
  sizeChart: z.record(z.any()).optional(),
  styleTags: z.array(z.string()).optional(),
  seasonTags: z.array(z.string()).optional(),
  occasionTags: z.array(z.string()).optional(),
  imageUrl: z.string().trim().min(1).max(500),
  stockQuantity: z.number().int().min(0).default(25),
  inStock: z.boolean().default(true),
  featured: z.boolean().default(false),
});

export const productUpdateSchema = productCreateSchema.partial();

export const measurementUpsertSchema = z.object({
  unit: z.enum(['metric', 'imperial']).default('metric'),
  height: z.number().positive(),
  weight: z.number().positive(),
  chest: z.number().positive(),
  waist: z.number().positive(),
  hips: z.number().positive(),
  shoulder: z.number().positive(),
  inseam: z.number().positive(),
  fitPreference: z.enum(['Slim', 'Regular', 'Relaxed']).default('Regular'),
});

export const photoScanSchema = z.object({
  imageId: objectIdSchema,
  heightCm: z.number().min(130).max(225),
  weightKg: z.number().min(35).max(180),
  fitPreference: z.enum(['Slim', 'Regular', 'Relaxed']).default('Regular'),
  mode: z.enum(['silhouette_heuristic', 'neural_pose']).default('silhouette_heuristic'),
  saveToProfile: z.boolean().default(false),
});

export const sizeRecommendationSchema = z.object({
  productId: objectIdSchema,
  heightCm: z.number().min(130).max(225).optional(),
  weightKg: z.number().min(35).max(180).optional(),
  chestCm: z.number().min(65).max(150).optional(),
  waistCm: z.number().min(50).max(140).optional(),
  hipsCm: z.number().min(70).max(155).optional(),
  shoulderCm: z.number().min(30).max(65).optional(),
  fitPreference: z.enum(['Slim', 'Regular', 'Relaxed']).optional(),
});

export const outfitRecommendationSchema = z.object({
  occasion: z.string().trim().max(64).default('studio'),
  season: z.string().trim().max(32).default('all'),
  preferredColor: z.string().trim().max(64).optional(),
  maxBudget: z.number().positive().optional(),
  anchorProductId: objectIdSchema.optional(),
  limit: z.number().int().min(1).max(10).default(3),
});

export const tryOnCreateSchema = z.object({
  userImageId: objectIdSchema,
  productId: objectIdSchema,
  selectedSize: z.string().min(1).max(12).default('M'),
  selectedColor: z.string().max(64).optional(),
  saveSession: z.boolean().default(false),
});

export const wishlistToggleSchema = z.object({
  productId: objectIdSchema,
});

export const orderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectIdSchema,
        size: z.string().min(1).max(12),
        color: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(120),
    street: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(24),
    country: z.string().trim().min(2).max(100),
  }),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(['member', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum(['processing', 'tailoring', 'shipped', 'delivered', 'cancelled']),
});
