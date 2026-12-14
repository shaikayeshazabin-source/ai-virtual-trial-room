import mongoose from 'mongoose';

const uploadedImageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    imageKind: {
      type: String,
      enum: ['user_photo', 'garment', 'avatar'],
      default: 'user_photo',
    },
    originalFilename: { type: String, required: true },
    storedFilename: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true, unique: true },
    publicUrl: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    sha256: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

const UploadedImage = mongoose.model('UploadedImage', uploadedImageSchema);
export default UploadedImage;
