import mongoose from 'mongoose';

/**
 * Checks whether a route/body identifier is a valid MongoDB ObjectId.
 */
export function isValidObjectId(value) {
  return mongoose.Types.ObjectId.isValid(String(value || '').trim());
}

/**
 * Escapes regex metacharacters from user search input to prevent ReDoS or invalid RegExp throws.
 */
export function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Converts a ZodError into a concise, human-readable summary string.
 */
export function formatZodError(error) {
  return error.issues
    .map((issue) => {
      const path = issue.path?.length ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    })
    .join('; ');
}
