import mongoose from 'mongoose';

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, match: /^#[0-9A-Fa-f]{6}$/ },
  },
  { _id: false }
);

const sizeChartBandSchema = new mongoose.Schema(
  {
    chest: { type: [Number], required: true },
    waist: { type: [Number], required: true },
    hips: { type: [Number], required: true },
    shoulder: { type: [Number], default: [38, 42] },
    length: { type: Number, default: 68 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ['Dresses', 'Outerwear', 'Tops', 'Tailoring', 'Trousers'],
      index: true,
    },
    garmentType: {
      type: String,
      enum: ['blazer', 'dress', 'trench', 'knit', 'shirt', 'jacket', 'trousers'],
      default: 'blazer',
    },
    price: { type: Number, required: true, min: 1 },
    originalPrice: { type: Number, default: null },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: null },
    fitType: {
      type: String,
      enum: ['Slim', 'Regular', 'Relaxed'],
      default: 'Regular',
    },
    fabric: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    sizes: {
      type: [String],
      default: ['XS', 'S', 'M', 'L', 'XL'],
    },
    colors: {
      type: [colorSchema],
      default: [{ name: 'Obsidian Black', hex: '#111114' }],
    },
    sizeChart: {
      type: Map,
      of: sizeChartBandSchema,
      default: {},
    },
    styleTags: { type: [String], default: [] },
    seasonTags: { type: [String], default: [] },
    occasionTags: { type: [String], default: [] },
    imageUrl: { type: String, required: true },
    stockQuantity: { type: Number, default: 25, min: 0 },
    inStock: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Product = mongoose.model('Product', productSchema);
export default Product;
