export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg, details) => new HttpError(400, msg, details);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);
export const forbidden = (msg = 'Forbidden') => new HttpError(403, msg);

/** Pick only allowed keys that are present on `body`. */
export function pick(body, keys) {
  const out = {};
  for (const k of keys) if (body && Object.prototype.hasOwnProperty.call(body, k)) out[k] = body[k];
  return out;
}

/** Build "SET a=$1, b=$2" from an object. Returns { sql, values }. */
export function buildUpdate(fields, startIndex = 1) {
  const keys = Object.keys(fields);
  const sql = keys.map((k, i) => `${k} = $${i + startIndex}`).join(', ');
  return { sql, values: keys.map((k) => fields[k]), next: startIndex + keys.length };
}

export function paging(q, defaults = { pageSize: 25 }) {
  const page = Math.max(0, parseInt(q.page ?? 0, 10) || 0);
  const pageSize = Math.min(500, Math.max(1, parseInt(q.pageSize ?? defaults.pageSize, 10) || defaults.pageSize));
  return { page, pageSize, offset: page * pageSize };
}
