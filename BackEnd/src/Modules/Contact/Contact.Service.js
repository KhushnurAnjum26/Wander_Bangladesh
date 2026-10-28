import jwt from 'jsonwebtoken';
import ContactMessage from '../../Models/ContactMessage.js';
import SiteSetting from '../../Models/SiteSetting.js';
import User from '../../Models/User.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { createNotification } from '../../Utils/Notify.js';
import getPagination from '../../Utils/Pagination.js';

// Shown until an admin saves their own details.
export const DEFAULT_CONTACT = {
  email: 'hello@explorebangladesh.com',
  phone: '+880 1700-000000',
  whatsapp: '',
  address: 'Chattogram, Bangladesh',
  hours: 'Sat - Thu, 9:00 AM - 6:00 PM',
};
const FIELDS = Object.keys(DEFAULT_CONTACT);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getContactInfo = async () => {
  const doc = await SiteSetting.findOne({ key: 'contact' }).lean();
  return { ...DEFAULT_CONTACT, ...(doc?.value || {}) };
};

export const saveContactInfo = async (body) => {
  const clean = {};
  for (const f of FIELDS) clean[f] = String(body[f] ?? '').trim().slice(0, 200);
  if (!EMAIL.test(clean.email)) throw new ApiError(400, 'Enter a valid email address');
  if (!clean.phone) throw new ApiError(400, 'Phone is required');
  clean.whatsapp = clean.whatsapp.replace(/\D/g, '');
  await SiteSetting.findOneAndUpdate({ key: 'contact' }, { value: clean }, { upsert: true });
  return { ...DEFAULT_CONTACT, ...clean };
};

// The Contact page is public, but if the sender sent a valid login token we link the message to them.
const userFromToken = async (header) => {
  try {
    const token = header?.split(' ')[1];
    if (!token) return null;
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id);
  } catch { return null; }
};

// very small spam guard: max 5 messages per IP per hour (resets when the server restarts)
const hits = new Map();
const tooMany = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
};

export const createMessage = async (body, authHeader, ip) => {
  if (tooMany(ip)) throw new ApiError(429, 'Too many messages. Please try again later.');
  const user = await userFromToken(authHeader);
  const name = String(body.name || user?.name || '').trim();
  const email = String(body.email || user?.email || '').trim();
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();

  if (name.length < 2) throw new ApiError(400, 'Please enter your name');
  if (!EMAIL.test(email)) throw new ApiError(400, 'Please enter a valid email');
  if (message.length < 10) throw new ApiError(400, 'Message must be at least 10 characters');
  if (message.length > 5000) throw new ApiError(400, 'Message is too long (max 5000 characters)');

  const doc = await ContactMessage.create({ name, email, subject, message, user: user?._id });

  // tell every admin
  const admins = await User.find({ role: 'admin' }).select('_id').lean();
  admins.forEach((a) =>
    createNotification(a._id, { type: 'contact', title: 'New contact message', message: `${name}: ${subject || message.slice(0, 60)}`, link: '/admin/contact' }));

  return { id: doc._id };
};

export const listMessages = async ({ status, search, ...q }) => {
  const filter = {};
  if (['new', 'read', 'replied'].includes(status)) filter.status = status;
  if (search) {
    const re = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: re }, { email: re }, { subject: re }, { message: re }];
  }
  const { page, limit, skip } = getPagination(q, 20, 50);
  const [items, total, unread] = await Promise.all([
    ContactMessage.find(filter).sort('-createdAt').skip(skip).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
    ContactMessage.countDocuments({ status: 'new' }),
  ]);
  return { items, total, unread, page, limit };
};

export const updateMessage = async (id, { status, adminNote }) => {
  const doc = await ContactMessage.findById(id);
  if (!doc) throw new ApiError(404, 'Message not found');
  if (status !== undefined) {
    if (!['new', 'read', 'replied'].includes(status)) throw new ApiError(400, 'Invalid status');
    doc.status = status;
  }
  if (adminNote !== undefined) doc.adminNote = String(adminNote).slice(0, 1000);
  return doc.save();
};

export const deleteMessage = async (id) => {
  const doc = await ContactMessage.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, 'Message not found');
};
