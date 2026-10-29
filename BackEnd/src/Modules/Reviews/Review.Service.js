import mongoose from 'mongoose';
import Review from '../../Models/Review.js';
import Package from '../../Models/Package.js';
import Booking from '../../Models/Booking.js';
import { ApiError } from '../../Utils/ApiResponse.js';

const assertId = (id, msg = 'Not found') => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, msg);
  return id;
};

// Keep Package.rating = average of its reviews
async function refreshRating(packageId) {
  const [s] = await Review.aggregate([
    { $match: { package: new mongoose.Types.ObjectId(String(packageId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' } } },
  ]);
  await Package.findByIdAndUpdate(packageId, { rating: s ? Math.round(s.avg * 10) / 10 : 0 });
}

// Public: reviews of one package
export const listForPackage = async (packageId) => {
  assertId(packageId, 'Package not found');
  const items = await Review.find({ package: packageId }).populate('user', 'name').sort({ createdAt: -1 });
  const avg = items.length ? items.reduce((n, r) => n + r.rating, 0) / items.length : 0;
  return { items, count: items.length, average: Math.round(avg * 10) / 10 };
};

// Traveller: my reviews
export const listMine = (userId) =>
  Review.find({ user: userId }).populate('package', 'title').sort({ createdAt: -1 });

// Traveller: review a package (only after a completed booking, once per package)
export const create = async (user, { packageId, rating, comment }) => {
  assertId(packageId, 'Package not found');
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) throw new ApiError(400, 'Rating must be 1 to 5');
  if (!(await Package.exists({ _id: packageId }))) throw new ApiError(404, 'Package not found');

  const done = await Booking.exists({
    traveller: user._id,
    package: packageId,
    status: { $in: ['completed', 'Completed'] },
  });
  if (!done) throw new ApiError(403, 'You can review a package only after completing a trip with it');

  try {
    const review = await Review.create({ user: user._id, package: packageId, rating: r, comment: String(comment || '').trim().slice(0, 1000) });
    await refreshRating(packageId);
    return review;
  } catch (e) {
    if (e.code === 11000) throw new ApiError(409, 'You already reviewed this package');
    throw e;
  }
};

// Traveller: edit my review
export const update = async (user, id, { rating, comment }) => {
  assertId(id, 'Review not found');
  const review = await Review.findOne({ _id: id, user: user._id });
  if (!review) throw new ApiError(404, 'Review not found');
  if (rating !== undefined) {
    const r = Number(rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) throw new ApiError(400, 'Rating must be 1 to 5');
    review.rating = r;
  }
  if (comment !== undefined) review.comment = String(comment).trim().slice(0, 1000);
  await review.save();
  await refreshRating(review.package);
  return review;
};

// Traveller: delete my review
export const remove = async (user, id) => {
  assertId(id, 'Review not found');
  const review = await Review.findOneAndDelete({ _id: id, user: user._id });
  if (!review) throw new ApiError(404, 'Review not found');
  await refreshRating(review.package);
};
