import Division from '../../Models/Division.js';
import Package from '../../Models/Package.js';
import { ApiError } from '../../Utils/ApiResponse.js';

// Sections of a division page that hold a list of items.
export const SECTIONS = ['touristSpots', 'popularAreas', 'routes', 'restaurants', 'activities', 'facilities'];

const SCALAR_FIELDS = [
  'name', 'tagline', 'description', 'heroImage', 'cardImage', 'mapColor',
  'capital', 'area', 'population', 'elevation', 'tags', 'layout', 'isPublished', 'order',
];

const pick = (obj = {}, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

const assertSection = (section) => {
  if (!SECTIONS.includes(section)) throw new ApiError(404, `Unknown section "${section}"`);
};

const findOrThrow = async (id, { onlyPublished = false } = {}) => {
  const filter = { id: String(id).toLowerCase() };
  if (onlyPublished) filter.isPublished = true;
  const division = await Division.findOne(filter);
  if (!division) throw new ApiError(404, 'Division not found');
  return division;
};

/* ---------- Public ---------- */

// Light payload for the Divisions overview page and the admin list.
export const getAllDivisions = (query = {}) => {
  const filter = {};
  if (query.type) filter['touristSpots.type'] = String(query.type);
  if (query.published !== undefined) filter.isPublished = query.published === 'true';

  const count = (field) => ({ $size: { $ifNull: [`$${field}`, []] } });
  return Division.aggregate([
    { $match: filter },
    { $sort: { order: 1, name: 1 } },
    {
      $project: {
        _id: 0, id: 1, name: 1, tagline: 1, description: 1, cardImage: 1, mapColor: 1,
        tags: 1, capital: 1, layout: 1, isPublished: 1,
        counts: Object.fromEntries(SECTIONS.map((s) => [s, count(s)])),
      },
    },
  ]);
};

// Everything the single-division page needs. Unpublished divisions are hidden from the public.
export const getDivisionById = (id) => findOrThrow(id, { onlyPublished: true });

/* ---------- Admin ---------- */

export const getDivisionForAdmin = (id) => findOrThrow(id);

export const createDivision = async (data) => {
  const exists = await Division.exists({ id: String(data?.id || '').toLowerCase() });
  if (exists) throw new ApiError(409, 'A division with this id already exists');
  const doc = pick(data, [...SCALAR_FIELDS, ...SECTIONS]);
  return Division.create({ ...doc, id: data.id });
};

export const updateDivision = async (id, data) => {
  const division = await findOrThrow(id);
  division.set(pick(data, [...SCALAR_FIELDS, ...SECTIONS]));
  await division.save(); // runs the schema validators, including sub-documents
  return division;
};

export const deleteDivision = async (id) => {
  const division = await findOrThrow(id);
  if (await Package.exists({ division: division.id })) {
    throw new ApiError(409, 'Cannot delete a division that still has packages');
  }
  await division.deleteOne();
  return { deleted: true };
};

/* ---------- Items inside a section ---------- */

export const addItem = async (id, section, data) => {
  assertSection(section);
  const division = await findOrThrow(id);
  division[section].push(data);
  await division.save();
  return division[section][division[section].length - 1];
};

export const updateItem = async (id, section, itemId, data) => {
  assertSection(section);
  const division = await findOrThrow(id);
  const item = division[section].id(itemId);
  if (!item) throw new ApiError(404, 'Item not found');
  item.set(data);
  await division.save();
  return item;
};

export const removeItem = async (id, section, itemId) => {
  assertSection(section);
  const division = await findOrThrow(id);
  if (!division[section].id(itemId)) throw new ApiError(404, 'Item not found');
  division[section].pull(itemId);
  await division.save();
  return { deleted: true };
};