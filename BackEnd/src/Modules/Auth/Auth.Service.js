import User from '../../Models/User.js';
import Agency from '../../Models/Agency.js';
import generateToken from '../../Utils/GenerateToken.js';
import { ApiError } from '../../Utils/ApiResponse.js';

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, isApproved: u.isApproved,
});

export const registerUser = async ({ name, email, password, role = 'traveller' }) => {
  if (!name || !email || !password) throw new ApiError(400, 'All fields are required');
  if (!['traveller', 'agency'].includes(role)) throw new ApiError(400, 'Invalid role');
  if (await User.findOne({ email })) throw new ApiError(409, 'Email already registered');

  const user = await User.create({ name, email, password, role, isApproved: role !== 'agency' });
  if (role === 'agency') await Agency.create({ user: user._id, companyName: name });

  return { token: generateToken(user._id), user: publicUser(user) };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');
  return { token: generateToken(user._id), user: publicUser(user) };
};

export const getMe = (user) => publicUser(user);

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) throw new ApiError(400, 'Both passwords are required');
  if (newPassword.length < 6) throw new ApiError(400, 'New password must be at least 6 characters');
  const user = await User.findById(userId).select('+password');
  if (!(await user.matchPassword(currentPassword))) throw new ApiError(401, 'Current password is wrong');
  user.password = newPassword; // hashed by the pre-save hook
  await user.save();
};

export const updateProfile = async (userId, { name }) => {
  if (!name?.trim()) throw new ApiError(400, 'Name is required');
  const user = await User.findByIdAndUpdate(userId, { name: name.trim() }, { new: true });
  return publicUser(user);
};
