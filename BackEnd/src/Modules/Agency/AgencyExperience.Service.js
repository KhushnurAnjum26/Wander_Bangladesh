import Package from '../../Models/Package.js';
import Booking from '../../Models/Booking.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';
import { assertValidId } from '../../Utils/ValidateId.js';
import { cleanSearch, escapeRegex } from '../../Utils/SearchText.js';

// An "experience" is a Package. Only these fields can be sent by the agency (owner, rating... can't be changed)
const EDITABLE = ['title', 'description', 'division', 'price', 'durationDays', 'maxPeople', 'images', 'category', 'availableDates'];
const CATEGORIES = ['adventure', 'cultural', 'nature', 'water', 'wellness'];
const STATUSES = ['draft', 'published', 'paused'];
const ACTIVE_BOOKING = ['pending', 'confirmed'];

const pick = (body = {}) => Object.fromEntries(EDITABLE.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// Checks only the fields that are present (create sends all required ones, edit may send a few)
const validate = (data, { creating }) => {
  const bad = (msg) => { throw new ApiError(400, msg); };
  if (creating) {
    for (const k of ['title', 'division', 'price', 'durationDays']) if (data[k] === undefined || data[k] === '') bad(`${k} is required`);
  }
  if (data.title !== undefined) {
    data.title = String(data.title).trim();
    if (data.title.length < 3 || data.title.length > 120) bad('Title must be 3 to 120 characters');
  }
  if (data.description !== undefined) data.description = String(data.description).trim().slice(0, 5000);
  if (data.division !== undefined) {
    data.division = String(data.division).trim().toLowerCase();
    if (!data.division) bad('Division is required');
  }
  if (data.price !== undefined) {
    data.price = Number(data.price);
    if (!Number.isFinite(data.price) || data.price < 0) bad('Price must be 0 or more');
  }
  if (data.durationDays !== undefined) {
    data.durationDays = Number(data.durationDays);
    if (!Number.isInteger(data.durationDays) || data.durationDays < 1 || data.durationDays > 60) bad('Duration must be 1 to 60 days');
  }
  if (data.maxPeople !== undefined) {
    data.maxPeople = Number(data.maxPeople);
    if (!Number.isInteger(data.maxPeople) || data.maxPeople < 1 || data.maxPeople > 500) bad('Guest limit must be 1 to 500');
  }
  if (data.category !== undefined && data.category !== '' && !CATEGORIES.includes(data.category)) bad(`Category must be one of: ${CATEGORIES.join(', ')}`);
  if (data.images !== undefined) {
    if (!Array.isArray(data.images) || data.images.some((i) => typeof i !== 'string') || data.images.length > 10) bad('Images must be a list of up to 10 links');
  }
  if (data.availableDates !== undefined) {
    if (!Array.isArray(data.availableDates)) bad('Available dates must be a list');
    data.availableDates = data.availableDates.map((d) => new Date(d));
    if (data.availableDates.some((d) => Number.isNaN(d.getTime()))) bad('Available dates must be valid dates');
  }
  return data;
};

// finds an experience ONLY if it belongs to this agency
const findOwn = async (agencyId, id) => {
  assertValidId(id, 'experience id');
  const experience = await Package.findOne({ _id: id, agency: agencyId });
  if (!experience) throw new ApiError(404, 'Experience not found');
  return experience;
};

const activeBookingCount = (packageId) => Booking.countDocuments({ package: packageId, status: { $in: ACTIVE_BOOKING } });

const withFlags = (experience, activeBookings) => ({ ...experience.toObject(), hiddenByAdmin: !experience.isActive, activeBookings });

// ?status=draft|published|paused  ?search=kaptai  ?page=1&limit=10
export const listExperiences = async (agencyId, query) => {
  const paging = getPagination(query);
  const filter = { agency: agencyId };
  if (query.status) {
    if (!STATUSES.includes(query.status)) throw new ApiError(400, 'Invalid status filter');
    filter.status = query.status === 'published' ? { $nin: ['draft', 'paused'] } : query.status;
  }
  const search = cleanSearch(query.search);
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const [items, total] = await Promise.all([
    Package.find(filter).sort('-createdAt').skip(paging.skip).limit(paging.limit),
    Package.countDocuments(filter),
  ]);
  const counts = await Booking.aggregate([
    { $match: { package: { $in: items.map((i) => i._id) }, status: { $in: ACTIVE_BOOKING } } },
    { $group: { _id: '$package', count: { $sum: 1 } } },
  ]);
  const countOf = (id) => counts.find((c) => c._id.equals(id))?.count ?? 0;
  return paginated(items.map((i) => withFlags(i, countOf(i._id))), total, paging);
};

export const getExperience = async (agencyId, id) => {
  const experience = await findOwn(agencyId, id);
  return withFlags(experience, await activeBookingCount(experience._id));
};

// a new experience starts as a draft unless the agency publishes it right away (status: 'published')
export const createExperience = async (user, body) => {
  const data = validate(pick(body), { creating: true });
  const status = body.status ?? 'draft';
  if (!STATUSES.includes(status)) throw new ApiError(400, 'Status must be draft, published or paused');
  const experience = await Package.create({ ...data, status, agency: user._id });
  return withFlags(experience, 0);
};

export const updateExperience = async (agencyId, id, body) => {
  const experience = await findOwn(agencyId, id);
  const data = validate(pick(body), { creating: false });
  if (Object.keys(data).length === 0) throw new ApiError(400, 'Nothing to update');
  Object.assign(experience, data);
  await experience.save();
  return withFlags(experience, await activeBookingCount(experience._id));
};

// pause / publish / back to draft. If the admin hid it, it stays hidden (see hiddenByAdmin).
export const setExperienceStatus = async (agencyId, id, status) => {
  if (!STATUSES.includes(status)) throw new ApiError(400, 'Status must be draft, published or paused');
  const experience = await findOwn(agencyId, id);
  experience.status = status;
  await experience.save();
  return withFlags(experience, await activeBookingCount(experience._id));
};

export const deleteExperience = async (agencyId, id) => {
  const experience = await findOwn(agencyId, id);
  const active = await activeBookingCount(experience._id);
  if (active > 0) throw new ApiError(409, `This experience has ${active} active booking${active > 1 ? 's' : ''}. Pause it instead of deleting.`);
  await experience.deleteOne();
};
