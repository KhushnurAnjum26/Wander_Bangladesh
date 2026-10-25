import Payment from '../../Models/Payment.js';
import Booking from '../../Models/Booking.js';
import { sslcz } from '../../Config/Payment.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import User from '../../Models/User.js';
import { PaymentMethod } from '../../Models/PaymentMethod.js';
import { assertObjectId } from '../../Utils/Helpers.js';

export const initPayment = async (bookingId, user) => {
  const booking = await Booking.findById(bookingId).populate('package', 'title');
  if (!booking || !booking.user.equals(user._id)) throw new ApiError(404, 'Booking not found');
  if (booking.paymentStatus === 'paid') throw new ApiError(400, 'Already paid');
  if (booking.status === 'cancelled') throw new ApiError(400, 'Booking is cancelled');

  const tran_id = `WB-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  await Payment.create({ booking: booking._id, user: user._id, amount: booking.totalPrice, transactionId: tran_id });

  const server = process.env.SERVER_URL;
  const data = {
    total_amount: booking.totalPrice,
    currency: 'BDT',
    tran_id,
    success_url: `${server}/api/payments/success`,
    fail_url: `${server}/api/payments/fail`,
    cancel_url: `${server}/api/payments/cancel`,
    ipn_url: `${server}/api/payments/ipn`,
    shipping_method: 'NO',
    product_name: booking.package?.title || 'Tour package',
    product_category: 'Travel',
    product_profile: 'general',
    cus_name: user.name,
    cus_email: user.email,
    cus_add1: 'Dhaka',
    cus_city: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: '01700000000',
    ship_name: user.name,
    ship_add1: 'Dhaka',
    ship_city: 'Dhaka',
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
  };

  const response = await sslcz().init(data);
  if (!response?.GatewayPageURL) throw new ApiError(502, response?.failedreason || 'Payment gateway error');
  return { url: response.GatewayPageURL, tran_id };
};

// Called when SSLCommerz sends the user back after paying
export const confirmPayment = async ({ tran_id, val_id }) => {
  const payment = await Payment.findOne({ transactionId: tran_id });
  if (!payment) throw new ApiError(404, 'Payment not found');
  if (payment.status === 'success') return payment; // already handled

  // Never trust the redirect alone — ask SSLCommerz to confirm
  const check = await sslcz().validate({ val_id });
  const ok = ['VALID', 'VALIDATED'].includes(check?.status) && Number(check.amount) >= payment.amount;

  payment.status = ok ? 'success' : 'failed';
  payment.method = check?.card_type || check?.card_issuer || 'SSLCommerz';
  payment.bankTranId = check?.bank_tran_id;
  await payment.save();

  if (ok) await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'paid' });
  return payment;
};

export const markFailed = async (tran_id) => {
  await Payment.findOneAndUpdate({ transactionId: tran_id, status: 'initiated' }, { status: 'failed' });
};

export const getMyPayments = (userId) =>
  Payment.find({ user: userId }).populate('booking', 'totalPrice travelDate status').sort('-createdAt');


/* ============ Traveller wallet, transactions and saved payment methods ============ */
const serializeTx = (t) => ({
  id: String(t._id), reference: t.reference, title: t.title, type: t.type, amount: t.amount,
  status: t.status, method: t.methodLabel || t.method || '', journeyId: t.booking ? String(t.booking) : null, createdAt: t.createdAt
});
const serializeMethod = (m) => ({
  id: String(m._id), kind: m.kind, label: m.label, last4: m.last4, holder: m.holder,
  expiry: m.expMonth ? `${String(m.expMonth).padStart(2, '0')}/${String(m.expYear).slice(-2)}` : null, isDefault: m.isDefault
});

export async function wallet(userId) {
  const u = await User.findById(userId).select('credits');
  return { credits: u.credits, currency: 'BDT' };
}
export async function listTransactions(userId, limit) {
  const rows = await Payment.find({ traveller: userId }).sort({ createdAt: -1, _id: -1 }).limit(Math.min(Number(limit) || 50, 200));
  return { transactions: rows.map(serializeTx) };
}
async function getTx(userId, id) {
  const t = await Payment.findOne({ _id: assertObjectId(id, 'Transaction not found.'), traveller: userId });
  if (!t) throw new ApiError(404, 'Transaction not found.');
  return t;
}
export async function getTransaction(userId, id) {
  return { transaction: serializeTx(await getTx(userId, id)) };
}
export async function receiptText(user, id) {
  const t = await getTx(user._id, id);
  const money = `BDT ${Math.abs(t.amount).toLocaleString('en-US')}`;
  const text = [
    'EXPLORE BANGLADESH - RECEIPT', '============================',
    `Reference : ${t.reference}`,
    `Date      : ${t.createdAt.toISOString().replace('T', ' ').slice(0, 19)} UTC`,
    `Customer  : ${user.name} <${user.email}>`,
    `Item      : ${t.title}`, `Type      : ${t.type}`,
    `Amount    : ${t.amount < 0 ? '-' : '+'}${money}`,
    `Method    : ${t.methodLabel || t.method || '-'}`, `Status    : ${t.status}`, ''
  ].join('\n');
  return { filename: `receipt-${t.reference}.txt`, text };
}
export async function listMethods(userId) {
  const rows = await PaymentMethod.find({ user: userId }).sort({ isDefault: -1, _id: 1 });
  return { methods: rows.map(serializeMethod) };
}
const brandOf = (n) => /^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : 'Card';
export async function addMethod(userId, d) {
  let doc;
  if (d.kind === 'card') {
    const [mm, yy] = d.expiry.split('/').map((s) => Number(s.trim()));
    const year = 2000 + yy;
    const now = new Date();
    if (year < now.getFullYear() || (year === now.getFullYear() && mm < now.getMonth() + 1)) {
      throw new ApiError(422, 'This card has expired.', { expiry: 'Card has expired' });
    }
    doc = { kind: 'card', label: brandOf(d.number), last4: d.number.slice(-4), holder: d.holder, expMonth: mm, expYear: year };
  } else {
    doc = { kind: 'bank', label: d.bankName, last4: d.accountNumber.slice(-4), holder: d.holder };
  }
  const count = await PaymentMethod.countDocuments({ user: userId });
  if (count >= 10) throw new ApiError(409, 'You can save up to 10 payment methods.');
  const saved = await PaymentMethod.create({ ...doc, user: userId, isDefault: count === 0 });
  return { method: serializeMethod(saved) };
}
export async function setDefaultMethod(userId, id) {
  const m = await PaymentMethod.findOne({ _id: assertObjectId(id, 'Payment method not found.'), user: userId });
  if (!m) throw new ApiError(404, 'Payment method not found.');
  await PaymentMethod.updateMany({ user: userId }, { isDefault: false });
  await PaymentMethod.updateOne({ _id: m._id }, { isDefault: true });
  return { ok: true };
}
export async function removeMethod(userId, id) {
  const m = await PaymentMethod.findOneAndDelete({ _id: assertObjectId(id, 'Payment method not found.'), user: userId });
  if (!m) throw new ApiError(404, 'Payment method not found.');
  if (m.isDefault) {
    const next = await PaymentMethod.findOne({ user: userId }).sort({ _id: 1 });
    if (next) await PaymentMethod.updateOne({ _id: next._id }, { isDefault: true });
  }
  return { deleted: true };
}
