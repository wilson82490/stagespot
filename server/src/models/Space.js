import mongoose from 'mongoose';
import { SPACE_CATEGORIES } from '../utils/categories.js';

const spaceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      maxlength: [120, 'Title must be 120 characters or fewer.'],
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
      maxlength: [2000, 'Description must be 2000 characters or fewer.'],
    },
    category: {
      type: String,
      enum: SPACE_CATEGORIES,
      required: [true, 'Category is required.'],
    },
    pricePerHour: {
      type: Number,
      required: [true, 'Price per hour is required.'],
      min: [1, 'Price per hour must be at least 1.'],
    },
    address: {
      type: String,
      required: [true, 'Address is required.'],
      trim: true,
      maxlength: [200, 'Address must be 200 characters or fewer.'],
    },
    // GeoJSON Point. Coordinates are always [longitude, latitude].
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: [true, 'Location coordinates are required.'],
        validate: {
          validator(value) {
            if (!Array.isArray(value) || value.length !== 2) return false;
            const [longitude, latitude] = value;
            return longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude <= 90;
          },
          message: 'Location must be [longitude, latitude].',
        },
      },
    },
    equipment: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Required by the $near filter on GET /api/spaces.
spaceSchema.index({ location: '2dsphere' });

const Space = mongoose.model('Space', spaceSchema);

export default Space;
