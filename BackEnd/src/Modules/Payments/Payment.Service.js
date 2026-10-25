import Payment from '../../Models/Payment.js';
import Booking from '../../Models/Booking.js';
import { sslcz } from '../../Config/Payment.js';
import { ApiError } from '../../Utils/ApiResponse.js';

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
