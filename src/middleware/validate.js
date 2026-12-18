const { fail } = require("./errors");
const integer = (v, f, min = 1, max = 2147483647) => {
  if (!Number.isInteger(v) || v < min || v > max) fail(400, `Invalid ${f}`, f);
  return v;
};
const number = (v, f, min = 1, max = 2147483647) => {
  if (typeof v !== "string" || !/^\d+$/.test(v)) fail(400, `Invalid ${f}`, f);
  return integer(Number(v), f, min, max);
};
const text = (v, f) => {
  if (typeof v !== "string" || !v.trim()) fail(400, `Invalid ${f}`, f);
  return v.trim();
};
const boolean = (v, f) => {
  if (typeof v !== "boolean") fail(400, `Invalid ${f}`, f);
  return v;
};
const nullable = (fn) => (v, f) => (v === null ? null : fn(v, f));
const year = (v, f) => integer(v, f, 1900, new Date().getFullYear() + 1);
const rules = {
  genre: { name: text },
  director: { name: text, birthYear: nullable(year) },
  movie: {
    title: text,
    year,
    durationMin: integer,
    description: nullable(text),
    isShowing: boolean,
    genreId: integer,
    directorId: nullable(integer),
  },
  review: {
    rating: (v, f) => integer(v, f, 1, 5),
    comment: nullable(text),
    authorName: text,
  },
};
const required = {
  genre: ["name"],
  director: ["name"],
  movie: ["title", "year", "durationMin", "genreId"],
  review: ["rating", "authorName"],
};
function validate(model) {
  return (req, res, next) => {
    try {
      const b = req.body;
      if (!b || typeof b !== "object" || Array.isArray(b))
        fail(400, "Expected JSON object");
      const out = {};
      for (const k of Object.keys(b)) {
        if (
          !Object.hasOwn(rules[model], k) ||
          (model === "review" && req.method === "PATCH" && k === "authorName")
        )
          fail(400, "Unknown or immutable field", k);
        out[k] = rules[model][k](b[k], k);
      }
      if (req.method === "POST")
        for (const k of required[model])
          if (!Object.hasOwn(out, k)) fail(400, "Required field", k);
      if (!Object.keys(out).length) fail(400, "Empty body");
      req.validated = out;
      next();
    } catch (e) {
      next(e);
    }
  };
}
function id(req) {
  return number(req.params.id, "id");
}
function pagination(q, allowed = []) {
  for (const k of Object.keys(q))
    if (!["page", "limit", ...allowed].includes(k))
      fail(400, "Unknown query parameter", k);
  const page = q.page === undefined ? 1 : number(q.page, "page"),
    limit = q.limit === undefined ? 10 : number(q.limit, "limit", 1, 50);
  return { page, limit, skip: (page - 1) * limit, take: limit };
}
function choice(v, f, values, def) {
  if (v === undefined) return def;
  if (!values.includes(v)) fail(400, `Invalid ${f}`, f);
  return v;
}
module.exports = { validate, id, pagination, number, choice, text };
