import { SupportRequest } from '../../Models/SupportRequest.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';
import { createNotification } from '../../Utils/Notify.js';

const TYPES = ['Booking assistance', 'Payment issue', 'Cash-out issue', 'Experience listing', 'Account', 'Other'];
const PRIORITIES = ['Standard', 'Urgent'];
const ref = (ticket) => `SR-${String(ticket._id).slice(-6).toUpperCase()}`;

const toDto = (t) => ({ _id: t._id, reference: ref(t), type: t.type, related: t.reference, priority: t.priority, description: t.description, status: t.status, createdAt: t.createdAt });

export const listRequests = async (userId, query) => {
  const paging = getPagination(query);
  const [items, total] = await Promise.all([
    SupportRequest.find({ user: userId }).sort('-createdAt').skip(paging.skip).limit(paging.limit),
    SupportRequest.countDocuments({ user: userId }),
  ]);
  return paginated(items.map(toDto), total, paging);
};

// body: { type, reference?, priority?, description }
export const createRequest = async (user, body = {}) => {
  const type = String(body.type ?? '').trim();
  if (!TYPES.includes(type)) throw new ApiError(400, `Request type must be one of: ${TYPES.join(', ')}`);
  const priority = body.priority ?? 'Standard';
  if (!PRIORITIES.includes(priority)) throw new ApiError(400, 'Priority must be Standard or Urgent');
  const description = String(body.description ?? '').trim();
  if (description.length < 10) throw new ApiError(400, 'Please describe the problem (at least 10 characters)');
  if (description.length > 2000) throw new ApiError(400, 'The description can be at most 2000 characters');
  const reference = String(body.reference ?? '').trim().slice(0, 40);

  const ticket = await SupportRequest.create({ user: user._id, type, reference, priority, description });
  createNotification(user._id, { type: 'system', title: 'Support request received', message: `${ref(ticket)} · ${type}`, link: '/agency/support' });
  return toDto(ticket);
};
