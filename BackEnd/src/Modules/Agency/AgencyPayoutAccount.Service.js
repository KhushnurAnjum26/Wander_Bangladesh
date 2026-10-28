import { PayoutAccount } from '../../Models/PayoutAccount.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { assertValidId } from '../../Utils/ValidateId.js';

// Never store full card/account numbers or CVC: only the label and the last 4 digits.
const KINDS = ['card', 'bank'];

const toDto = (m) => ({
  _id: m._id, kind: m.kind, label: m.label, last4: m.last4, holder: m.holder,
  expMonth: m.expMonth, expYear: m.expYear, isDefault: m.isDefault, createdAt: m.createdAt,
});

export const listMethods = async (userId) =>
  (await PayoutAccount.find({ agency: userId }).sort('-isDefault -createdAt')).map(toDto);

export const addMethod = async (userId, body = {}) => {
  const kind = body.kind;
  if (!KINDS.includes(kind)) throw new ApiError(400, 'Choose card or bank');
  const label = String(body.label ?? '').trim();
  if (label.length < 2 || label.length > 60) throw new ApiError(400, 'Enter the bank or card name (2 to 60 characters)');
  const last4 = String(body.last4 ?? '').trim();
  if (!/^\d{4}$/.test(last4)) throw new ApiError(400, 'last4 must be exactly 4 digits');
  const holder = String(body.holder ?? '').trim().slice(0, 80);

  const data = { agency: userId, kind, label, last4, holder };
  if (kind === 'card') {
    const expMonth = Number(body.expMonth);
    const expYear = Number(body.expYear);
    if (!Number.isInteger(expMonth) || expMonth < 1 || expMonth > 12) throw new ApiError(400, 'Expiry month must be 1 to 12');
    if (!Number.isInteger(expYear) || expYear < new Date().getFullYear() || expYear > new Date().getFullYear() + 20) throw new ApiError(400, 'Expiry year is not valid');
    if (expYear === new Date().getFullYear() && expMonth < new Date().getMonth() + 1) throw new ApiError(400, 'This card has expired');
    Object.assign(data, { expMonth, expYear });
  }

  const count = await PayoutAccount.countDocuments({ agency: userId });
  if (count >= 10) throw new ApiError(409, 'You can save up to 10 payout accounts');
  // the first method is the default one; or when the agency asks for it
  data.isDefault = count === 0 || body.isDefault === true;
  if (data.isDefault) await PayoutAccount.updateMany({ agency: userId }, { isDefault: false });
  return toDto(await PayoutAccount.create(data));
};

const findOwn = async (userId, id) => {
  assertValidId(id, 'payout account id');
  const method = await PayoutAccount.findOne({ _id: id, agency: userId });
  if (!method) throw new ApiError(404, 'Payout account not found');
  return method;
};

export const makeDefault = async (userId, id) => {
  const method = await findOwn(userId, id);
  await PayoutAccount.updateMany({ agency: userId }, { isDefault: false });
  method.isDefault = true;
  await method.save();
  return toDto(method);
};

export const removeMethod = async (userId, id) => {
  const method = await findOwn(userId, id);
  await method.deleteOne();
  // keep one default if any method is left
  if (method.isDefault) {
    const next = await PayoutAccount.findOne({ agency: userId }).sort('-createdAt');
    if (next) { next.isDefault = true; await next.save(); }
  }
};
