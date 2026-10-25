import jwt from 'jsonwebtoken';

// Accepts either a user id (our Auth code) or a whole user object (teammate's code)
export const generateToken = (userOrId) => {
  const id = userOrId?._id ?? userOrId?.id ?? userOrId;
  const payload = { id: String(id) };
  if (userOrId?.role) payload.role = userOrId.role;
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

export default generateToken; // our modules: import generateToken from '...'