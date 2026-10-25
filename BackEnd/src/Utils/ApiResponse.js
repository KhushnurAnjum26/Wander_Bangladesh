// ApiResponse.js
export const sendSuccess = (res, data, message = 'Success', status = 200) =>
  res.status(status).json({ success: true, message, data });

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}


/** Every successful response has the same shape: { success, message, data }. */
export class ApiResponse {
  constructor(statusCode, data = null, message = "Success") {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

export const sendResponse = (res, statusCode, data = null, message = "Success") =>
  res.status(statusCode).json(new ApiResponse(statusCode, data, message));
/** Throw this from services/controllers; the ErrorHandler middleware turns it into a JSON response. */

export class ApiError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional { field: "message" } map for form validation
  }
}
