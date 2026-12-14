import mongoose from 'mongoose';

const tryOnSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userImage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedImage',
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    userPhotoUrl: { type: String, required: true },
    garmentImageUrl: { type: String, required: true },
    selectedSize: { type: String, required: true },
    selectedColor: { type: String, required: true },
    colorHex: { type: String, required: true },
    recommendedSize: { type: String, default: null },
    fitConfidence: { type: Number, default: null },
    provider: {
      type: String,
      enum: ['fashn', 'replicate', 'fal'],
      required: true,
    },
    providerJobId: { type: String, required: true },
    resultImageUrl: { type: String, required: true },
    resultPublicId: { type: String, required: true },
    processingMs: { type: Number, required: true },
    isSaved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const TryOnSession = mongoose.model('TryOnSession', tryOnSessionSchema);
export default TryOnSession;
