import Space from '../models/Space.js';
import { SPACE_CATEGORIES } from '../utils/categories.js';
import { httpError } from '../utils/httpError.js';
import { escapeRegex, parseStringList } from '../utils/strings.js';
import { isCloudinaryConfigured, uploadImageBuffer } from '../utils/cloudinary.js';

export const getSpaces = async (req, res, next) => {
  try {
    const { category, q, lat, lng, distance } = req.query;
    const filter = {};

    if (category) {
      if (!SPACE_CATEGORIES.includes(category)) {
        throw httpError(400, 'Category must be SALA_PROVA, SPAZIO_ESPOSITIVO, or TEATRO.');
      }
      filter.category = category;
    }

    if (q && String(q).trim()) {
      const pattern = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [
        { title: pattern },
        { description: pattern },
        { address: pattern },
        { equipment: pattern },
      ];
    }

    const hasLat = lat !== undefined && lat !== '';
    const hasLng = lng !== undefined && lng !== '';

    if (hasLat || hasLng) {
      if (!hasLat || !hasLng) {
        throw httpError(400, 'Both lat and lng are required for a distance search.');
      }

      const latitude = Number(lat);
      const longitude = Number(lng);
      const kilometers = Number(distance || 25);

      if ([latitude, longitude, kilometers].some((value) => Number.isNaN(value))) {
        throw httpError(400, 'lat, lng, and distance must be numbers.');
      }

      if (kilometers <= 0 || kilometers > 500) {
        throw httpError(400, 'Distance must be between 1 and 500 km.');
      }

      // $near sorts by distance and requires the 2dsphere index on location.
      // Coordinates are [longitude, latitude], not the other way around.
      filter.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: kilometers * 1000,
        },
      };
    }

    let query = Space.find(filter).populate('host', 'name');

    // MongoDB rejects a sort on a query that already uses $near.
    if (!filter.location) {
      query = query.sort({ createdAt: -1 });
    }

    const spaces = await query.limit(100);
    res.json(spaces);
  } catch (error) {
    next(error);
  }
};

export const getSpace = async (req, res, next) => {
  try {
    const space = await Space.findById(req.params.id).populate('host', 'name');
    if (!space) {
      throw httpError(404, 'Space not found.');
    }
    res.json(space);
  } catch (error) {
    next(error);
  }
};

export const getMySpaces = async (req, res, next) => {
  try {
    const spaces = await Space.find({ host: req.user._id }).sort({ createdAt: -1 });
    res.json(spaces);
  } catch (error) {
    next(error);
  }
};

export const createSpace = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const category = req.body.category;
    const address = String(req.body.address || '').trim();
    const price = Number(req.body.pricePerHour);
    const longitude = Number(req.body.longitude);
    const latitude = Number(req.body.latitude);

    if (!title || !description || !category || !address) {
      throw httpError(400, 'Title, description, category, and address are required.');
    }

    if (!SPACE_CATEGORIES.includes(category)) {
      throw httpError(400, 'Category must be SALA_PROVA, SPAZIO_ESPOSITIVO, or TEATRO.');
    }

    if (Number.isNaN(price) || price <= 0) {
      throw httpError(400, 'Price per hour must be a number greater than 0.');
    }

    if (
      Number.isNaN(longitude) ||
      Number.isNaN(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      throw httpError(400, 'Longitude and latitude must be valid coordinates.');
    }

    const equipment = parseStringList(req.body.equipment);
    const imageUrls = parseStringList(req.body.imageUrls);
    let uploaded = [];

    if (req.files?.length) {
      if (!isCloudinaryConfigured()) {
        throw httpError(
          400,
          'Image files were sent, but Cloudinary is not configured. Add the Cloudinary keys or paste image URLs instead.'
        );
      }
      uploaded = await Promise.all(req.files.map((file) => uploadImageBuffer(file.buffer)));
    }

    const images = [...uploaded, ...imageUrls];
    if (!images.length) {
      throw httpError(400, 'Add at least one image file or image URL.');
    }

    const space = await Space.create({
      title,
      description,
      category,
      pricePerHour: Math.round(price * 100) / 100,
      address,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude],
      },
      equipment,
      images,
      host: req.user._id,
    });

    res.status(201).json(space);
  } catch (error) {
    next(error);
  }
};
