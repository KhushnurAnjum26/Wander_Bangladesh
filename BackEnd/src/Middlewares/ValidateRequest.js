import { ApiError } from "../Utils/ApiError.js";

/**
 * validate(zodSchema, "body" | "query" | "params")
 * On success the parsed (trimmed / coerced / defaulted) data replaces the raw input.
 */
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (result.success) {
    req[source] = result.data;
    return next();
  }
  const errors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "_";
    if (!errors[key]) errors[key] = issue.message;
  }
  next(new ApiError(422, "Please check the highlighted fields.", errors));
};
