class HttpError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
const fail = (status, message, field) => {
  throw new HttpError(status, message, field);
};
const wrap = (fn) => (req, res, next) =>
  Promise.resolve()
    .then(() => fn(req, res, next))
    .catch(next);
function notFound(req, res, next) {
  next(new HttpError(404, "Route not found"));
}
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = err.status || 500,
    message = err.message,
    field = err.field;
  if (err.code === "P2002") {
    status = 409;
    message = "Duplicate value";
    field = req.path.includes("reviews") ? "authorName" : "name";
  }
  const errorText = String(err.message || "");
  if (
    ["P2003", "P2014", "23001", "23503"].includes(err.code) ||
    errorText.includes("violates RESTRICT setting") ||
    errorText.includes("violates foreign key constraint")
  ) {
    status = req.method === "DELETE" ? 409 : 400;
    message =
      req.method === "DELETE"
        ? "Cannot delete a record referenced by another record"
        : "Foreign key constraint failed";
  }
  if (err.code === "P2025") {
    status = 404;
    message = "Record not found";
  }
  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON";
  }
  if (status >= 500) {
    console.error(err);
    message = "Internal server error";
  }
  res.status(status).json({ message, ...(field ? { field } : {}) });
}
module.exports = { fail, wrap, notFound, errorHandler };
