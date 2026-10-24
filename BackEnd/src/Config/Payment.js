import SSLCommerzPayment from 'sslcommerz-lts';

export const sslcz = () =>
  new SSLCommerzPayment(
    process.env.SSLC_STORE_ID,
    process.env.SSLC_STORE_PASSWD,
    process.env.SSLC_IS_LIVE === 'true'
  );