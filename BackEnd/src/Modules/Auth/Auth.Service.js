import User from '../../Models/User.js';
import Agency from '../../Models/Agency.js';
import generateToken from '../../Utils/GenerateToken.js';
import { ApiError } from '../../Utils/ApiResponse.js';

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, isApproved: u.isApproved,
});

const PORTAL_LABEL = { traveller: 'traveller', agency: 'agency', admin: 'admin' };

// Public sign-up: travellers and agencies only (admins are created by another admin in the dashboard)
export const registerUser = async ({ name, email, password, role = 'traveller', companyName, phone, licenseNumber, address, division }) => {
  if (!name || !email || !password) throw new ApiError(400, 'All fields are required');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (!['traveller', 'agency'].includes(role)) throw new ApiError(400, 'Invalid account type');
  if (role === 'agency' && !companyName?.trim()) throw new ApiError(400, 'Company name is required');
  if (await User.findOne({ email: String(email).toLowerCase() })) throw new ApiError(409, 'Email already registered');

  const user = await User.create({ name, email, password, role, phone: phone || '', isApproved: role !== 'agency' });
  if (role === 'agency') {
    await Agency.create({
      user: user._id,
      companyName: companyName.trim(),
      phone: phone || '',
      licenseNumber: licenseNumber || '',
      address: address || '',
      division: division || '',
    });
  }
  return { token: generateToken(user._id), user: publicUser(user) };
};

// portal = which login page was used: 'traveller' | 'agency' | 'admin'
export const loginUser = async ({ email, password, portal }) => {
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password || ''))) throw new ApiError(401, 'Invalid email or password');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked');
  if (portal && PORTAL_LABEL[portal] && user.role !== portal) {
    throw new ApiError(403, `This is ${user.role === 'admin' ? 'an admin' : `a ${user.role}`} account — please use the ${user.role} login page.`);
  }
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
