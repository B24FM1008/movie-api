const test = require("node:test");
const assert = require("node:assert/strict");
const {
  number,
  pagination,
  choice,
  text,
  validate,
} = require("../src/middleware/validate");
const { errorHandler } = require("../src/middleware/errors");
const bad = (e) => e.status === 400;
test("numeric parameters reject invalid values", () => {
  for (const value of ["abc", "0", "-1", "1.5", "", ["1"]])
    assert.throws(() => number(value, "id"), bad);
  assert.equal(number("4", "minRating", 1, 5), 4);
  assert.throws(() => number("6", "minRating", 1, 5), bad);
});
test("pagination defaults and bounds", () => {
  assert.deepEqual(pagination({}), { page: 1, limit: 10, skip: 0, take: 10 });
  assert.equal(pagination({ page: "3", limit: "5" }).skip, 10);
  assert.throws(() => pagination({ limit: "100" }), bad);
  assert.throws(() => pagination({ page: "0" }), bad);
  assert.throws(() => pagination({ unknown: "1" }), bad);
});
test("text and choice validation", () => {
  assert.equal(text("  Movie  ", "title"), "Movie");
  assert.throws(() => text("  ", "title"), bad);
  assert.throws(() => choice("password", "sort", ["year", "title"]), bad);
});
function checkBody(model, method, body) {
  const req = { method, body };
  let error;
  validate(model)(req, {}, (e) => {
    error = e;
  });
  if (error) throw error;
  return req.validated;
}
test("body validation, partial updates and unknown fields", () => {
  assert.deepEqual(checkBody("movie", "PATCH", { isShowing: false }), {
    isShowing: false,
  });
  assert.throws(
    () => checkBody("movie", "POST", { title: "Missing fields" }),
    bad,
  );
  assert.throws(() => checkBody("movie", "PATCH", { id: 5 }), bad);
  assert.throws(
    () => checkBody("review", "POST", { rating: 7, authorName: "Test" }),
    bad,
  );
  assert.throws(() => checkBody("genre", "POST", { name: " " }), bad);
});
function responseFor(error, method = "DELETE", path = "/genres/6") {
  const result = {};
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  errorHandler(error, { method, path }, res, () => {});
  return result;
}
test("foreign key restrict errors return 409", () => {
  for (const error of [
    { code: "P2003" },
    { code: "23001" },
    { message: "violates RESTRICT setting of foreign key constraint" },
  ]) {
    assert.equal(responseFor(error).status, 409);
  }
  assert.equal(responseFor({ code: "P2003" }, "POST", "/movies").status, 400);
});
test("duplicate reviews and missing records map to correct status", () => {
  const duplicate = responseFor({ code: "P2002" }, "POST", "/movies/1/reviews");
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.field, "authorName");
  assert.equal(responseFor({ code: "P2025" }).status, 404);
  assert.equal(
    responseFor({ type: "entity.parse.failed" }, "POST").status,
    400,
  );
});
