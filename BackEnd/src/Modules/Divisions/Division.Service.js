import Division from '../../Models/Division.js';
import { ApiError } from '../../Utils/ApiResponse.js';

export const getAllDivisions = (query) => {
  const filter = query.type ? { 'touristSpots.type': query.type } : {};
  return Division.find(filter);
};

export const getDivisionById = async (id) => {
  const division = await Division.findOne({ id }); // 'dhaka', 'sylhet'...
  if (!division) throw new ApiError(404, 'Division not found');
  return division;
};

export const createDivision = (data) => Division.create(data);
export const updateDivision = (id, data) => Division.findOneAndUpdate({ id }, data, { new: true });