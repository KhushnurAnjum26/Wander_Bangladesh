import mongoose from 'mongoose';
import { ApiError } from './ApiResponse.js';

// Stops a bad id like "abc" from reaching the database (it would crash with a CastError).
export const assertValidId = (id, name = 'id') => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, `Invalid ${name}`);
  return id;
};
