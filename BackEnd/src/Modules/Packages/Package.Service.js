import Package from '../../Models/Package.js';
import { ApiError } from '../../Utils/ApiResponse.js';

export const getPackages = ({ division, category, minPrice, maxPrice }) => {
  // Public list: only packages the agency has published.
  // Old documents without a status field still show.
  const filter = {
    isActive: true,
    $or: [{ status: 'published' }, { status: { $exists: false } }],
  };
  if (division) filter.division = division;
  if (category) filter.category = category;
  if (minPrice || maxPrice) filter.price = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  return Package.find(filter).populate('agency', 'name email').sort('-createdAt');
};

export const getPackageById = async (id) => {
  const pkg = await Package.findById(id).populate('agency', 'name email');
  if (!pkg) throw new ApiError(404, 'Package not found');
  return pkg;
};

export const getMyPackages = (agencyId) => Package.find({ agency: agencyId }).sort('-createdAt');

export const createPackage = (data, user) => {
  if (!user.isApproved) throw new ApiError(403, 'Agency not approved yet');
  return Package.create({ ...data, agency: user._id });
};

const checkOwner = async (id, user) => {
  const pkg = await Package.findById(id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (user.role !== 'admin' && !pkg.agency.equals(user._id)) throw new ApiError(403, 'Not your package');
  return pkg;
};

export const updatePackage = async (id, data, user) => {
  const pkg = await checkOwner(id, user);
  delete data.agency; // can't change owner
  Object.assign(pkg, data);
  return pkg.save();
};

export const deletePackage = async (id, user) => {
  const pkg = await checkOwner(id, user);
  await pkg.deleteOne();
};