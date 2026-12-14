import mongoose from 'mongoose';

const measurementSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    unit: {
      type: String,
      enum: ['metric', 'imperial'],
      default: 'metric',
    },
    heightCm: { type: Number, required: true, min: 130, max: 225 },
    weightKg: { type: Number, required: true, min: 35, max: 180 },
    chestCm: { type: Number, required: true, min: 65, max: 150 },
    waistCm: { type: Number, required: true, min: 50, max: 140 },
    hipsCm: { type: Number, required: true, min: 70, max: 155 },
    shoulderCm: { type: Number, required: true, min: 30, max: 65 },
    inseamCm: { type: Number, required: true, min: 55, max: 105 },
    fitPreference: {
      type: String,
      enum: ['Slim', 'Regular', 'Relaxed'],
      default: 'Regular',
    },
    bodyShape: {
      type: String,
      enum: ['Hourglass', 'Pear', 'Inverted Triangle', 'Athletic', 'Rectangle'],
      required: true,
    },
    bmi: { type: Number, required: true },
    waistHipRatio: { type: Number, required: true },
    source: {
      type: String,
      enum: ['manual', 'silhouette_heuristic'],
      default: 'manual',
    },
  },
  { timestamps: true }
);

const Measurement = mongoose.model('Measurement', measurementSchema);
export default Measurement;
