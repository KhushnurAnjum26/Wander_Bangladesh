// Every response has the same shape: { success, message, data }

export class ApiResponse {
  constructor(statusCode, data = null, message = 'Success') {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

// Our modules: sendSuccess(res, data, message, status)
export const sendSuccess = (res, data, message = 'Success', status = 200) =>
  res.status(status).json(new ApiResponse(status, data, message));

// Teammate's modules: sendResponse(res, statusCode, data, message)
export const sendResponse = (res, statusCode, data = null, message = 'Success') =>
  res.status(statusCode).json(new ApiResponse(statusCode, data, message));

// Throw this from services/controllers; ErrorHandler turns it into JSON.
// Sets both .status (our code) and .statusCode (teammate's code).
export class ApiError extends Error {
  constructor(status, message, errors = undefined) {
    super(message);
    this.status = status;
    this.statusCode = status;
    this.errors = errors; // optional { field: "message" } map for form validation
  }
}

export default ApiError;