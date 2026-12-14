import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import Measurement from '../models/Measurement.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Wishlist from '../models/Wishlist.js';
import { classifyBodyShape } from '../services/measurementService.js';
import { DEFAULT_SIZE_CHART } from '../services/sizeService.js';

const SEED_PRODUCTS = [
  {
    name: 'Structured Wool Atelier Blazer',
    brand: 'NOIR & VIOLET',
    category: 'Tailoring',
    garmentType: 'blazer',
    price: 289,
    originalPrice: 340,
    rating: 4.9,
    reviewsCount: 142,
    badge: 'AI Best Match',
    fitType: 'Slim',
    fabric: '96% Virgin Merino Wool, 4% Elastane',
    description:
      'Architectural single-breasted blazer with sharp padded shoulders and sculpted waist darting.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Obsidian Black', hex: '#111114' },
      { name: 'Soft Lavender', hex: '#C4B5FD' },
      { name: 'Chalk White', hex: '#F4F4F5' },
    ],
    sizeChart: DEFAULT_SIZE_CHART,
    styleTags: ['Minimalist Tailoring', 'Monochrome', 'Soft Lavender'],
    seasonTags: ['autumn', 'winter', 'spring'],
    occasionTags: ['studio', 'office', 'evening'],
    imageUrl:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 30,
    inStock: true,
    featured: true,
  },
  {
    name: 'Lilac Silk Bias-Cut Midi Dress',
    brand: 'LUMIÈRE STUDIO',
    category: 'Dresses',
    garmentType: 'dress',
    price: 245,
    originalPrice: null,
    rating: 4.8,
    reviewsCount: 98,
    badge: 'New Arrival',
    fitType: 'Regular',
    fabric: '100% Mulberry Silk Charmeuse',
    description:
      'Fluid bias-cut silhouette that skims the body with subtle sheen and effortless movement.',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Wisteria Mist', hex: '#DDD6FE' },
      { name: 'Midnight Ink', hex: '#18181B' },
      { name: 'Pearl Ivory', hex: '#FAFAFA' },
    ],
    sizeChart: DEFAULT_SIZE_CHART,
    styleTags: ['Evening Silk', 'Soft Lavender'],
    seasonTags: ['spring', 'summer', 'autumn'],
    occasionTags: ['evening', 'cocktail', 'studio'],
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 22,
    inStock: true,
    featured: true,
  },
  {
    name: 'Monochrome Belted Trench Coat',
    brand: 'ATELIER VANCE',
    category: 'Outerwear',
    garmentType: 'trench',
    price: 395,
    originalPrice: 450,
    rating: 4.9,
    reviewsCount: 215,
    badge: 'Bestseller',
    fitType: 'Relaxed',
    fabric: 'Water-Repellent Organic Cotton Gabardine',
    description:
      'Double-breasted storm-flap trench coat featuring horn buttons and removable waist belt.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Jet Black', hex: '#09090B' },
      { name: 'Stone White', hex: '#E4E4E7' },
      { name: 'Dusk Lilac', hex: '#A78BFA' },
    ],
    sizeChart: DEFAULT_SIZE_CHART,
    styleTags: ['Architectural Outerwear', 'Monochrome'],
    seasonTags: ['autumn', 'winter', 'spring'],
    occasionTags: ['studio', 'travel', 'office', 'evening'],
    imageUrl:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 18,
    inStock: true,
    featured: true,
  },
  {
    name: 'Sculpted Ribbed Mock-Neck Knit',
    brand: 'KINETIC FORM',
    category: 'Tops',
    garmentType: 'knit',
    price: 128,
    originalPrice: null,
    rating: 4.7,
    reviewsCount: 76,
    badge: 'AI Best Match',
    fitType: 'Slim',
    fabric: '70% Viscose, 30% Fine Cashmere Blend',
    description:
      'Second-skin ribbed knit top with elongated cuffs designed for layered minimalist styling.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Lavender Haze', hex: '#E9D5FF' },
      { name: 'Carbon Black', hex: '#18181B' },
      { name: 'Pure Optic White', hex: '#FFFFFF' },
    ],
    sizeChart: DEFAULT_SIZE_CHART,
    styleTags: ['Minimalist Tailoring', 'Soft Lavender'],
    seasonTags: ['autumn', 'winter', 'spring'],
    occasionTags: ['studio', 'casual', 'office'],
    imageUrl:
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 40,
    inStock: true,
    featured: true,
  },
  {
    name: 'High-Waist Pleated Wide Trousers',
    brand: 'NOIR & VIOLET',
    category: 'Trousers',
    garmentType: 'trousers',
    price: 195,
    originalPrice: 230,
    rating: 4.8,
    reviewsCount: 119,
    badge: 'Bestseller',
    fitType: 'Relaxed',
    fabric: 'Japanese Triacetate Crepe',
    description:
      'Full-length tailored trousers with twin front pleats and fluid wide-leg drape.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Pitch Black', hex: '#09090B' },
      { name: 'Alabaster', hex: '#F4F4F5' },
      { name: 'Soft Mauve', hex: '#C4B5FD' },
    ],
    sizeChart: DEFAULT_SIZE_CHART,
    styleTags: ['Minimalist Tailoring', 'Monochrome'],
    seasonTags: ['spring', 'summer', 'autumn', 'winter'],
    occasionTags: ['studio', 'office', 'evening'],
    imageUrl:
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 35,
    inStock: true,
    featured: false,
  },
  {
    name: 'Cropped Bouclé Moto Jacket',
    brand: 'ATELIER VANCE',
    category: 'Outerwear',
    garmentType: 'jacket',
    price: 320,
    originalPrice: 380,
    rating: 4.9,
    reviewsCount: 89,
    badge: 'Limited',
    fitType: 'Slim',
    fabric: 'Textured Cotton-Wool Bouclé',
    description:
      'Modern cropped silhouette blending classic moto asymmetry with tailored bouclé texture.',
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Black Tweed', hex: '#18181B' },
      { name: 'Violet Frost', hex: '#C4B5FD' },
    ],
    sizeChart: {
      XS: DEFAULT_SIZE_CHART.XS,
      S: DEFAULT_SIZE_CHART.S,
      M: DEFAULT_SIZE_CHART.M,
      L: DEFAULT_SIZE_CHART.L,
    },
    styleTags: ['Architectural Outerwear', 'Monochrome'],
    seasonTags: ['autumn', 'winter'],
    occasionTags: ['evening', 'studio'],
    imageUrl:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    stockQuantity: 12,
    inStock: true,
    featured: false,
  },
];

export async function ensureSeedData() {
  let member = await User.findOne({ email: 'aria.vance@atelier.ai' });
  if (!member) {
    member = await User.create({
      name: 'Aria Vance',
      email: 'aria.vance@atelier.ai',
      password: 'Fashion2026!',
      role: 'member',
      location: 'New York, NY',
      stylePreferences: ['Minimalist Tailoring', 'Monochrome', 'Soft Lavender'],
    });

    await Measurement.create({
      user: member._id,
      unit: 'metric',
      heightCm: 170,
      weightKg: 62,
      chestCm: 88,
      waistCm: 69,
      hipsCm: 94,
      shoulderCm: 40,
      inseamCm: 78,
      fitPreference: 'Regular',
      bodyShape: classifyBodyShape(88, 69, 94, 40),
      bmi: 21.5,
      waistHipRatio: 0.73,
      source: 'manual',
    });
  }

  const adminExists = await User.findOne({ email: 'admin@atelier.ai' });
  if (!adminExists) {
    await User.create({
      name: 'Camille Laurent',
      email: 'admin@atelier.ai',
      password: 'Admin2026!',
      role: 'admin',
      location: 'Paris, FR',
      stylePreferences: ['Architectural Outerwear', 'Monochrome'],
    });
  }

  if ((await Product.countDocuments()) === 0) {
    const inserted = await Product.insertMany(SEED_PRODUCTS);
    await Wishlist.findOneAndUpdate(
      { user: member._id },
      { user: member._id, products: [inserted[0]._id, inserted[1]._id] },
      { upsert: true }
    );
  }
}

const isCli =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  connectDB()
    .then(async () => {
      await ensureSeedData();
      console.log('MongoDB seed completed successfully.');
      await disconnectDB();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
