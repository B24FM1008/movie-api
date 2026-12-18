const db = require("../db");
const { fail } = require("../middleware/errors");
const {
  id,
  pagination,
  number,
  choice,
  text,
} = require("../middleware/validate");
const movieInclude = {
  genre: true,
  director: true,
  _count: { select: { reviews: true } },
};
const countInclude = { _count: { select: { movies: true } } };
async function exists(model, id, field) {
  const row = await db[model].findUnique({ where: { id } });
  if (!row) fail(field ? 400 : 404, `${model} not found`, field);
  return row;
}
async function list(model, where, p, include, orderBy) {
  const [data, total] = await db.$transaction([
    db[model].findMany({ where, skip: p.skip, take: p.take, include, orderBy }),
    db[model].count({ where }),
  ]);
  return {
    data,
    meta: {
      page: p.page,
      limit: p.limit,
      total,
      pages: Math.ceil(total / p.limit),
    },
  };
}
async function references(data) {
  if (data.genreId !== undefined)
    await exists("genre", data.genreId, "genreId");
  if (data.directorId != null)
    await exists("director", data.directorId, "directorId");
}
function crud(model, include) {
  return {
    list: async (req, res) =>
      res.json(
        await list(model, {}, pagination(req.query), include, { id: "asc" }),
      ),
    get: async (req, res) => {
      const row = await db[model].findUnique({
        where: { id: id(req) },
        include,
      });
      if (!row) fail(404, "Record not found");
      res.json(row);
    },
    create: async (req, res) => {
      if (model === "movie") await references(req.validated);
      res
        .status(201)
        .json(await db[model].create({ data: req.validated, include }));
    },
    update: async (req, res) => {
      const key = id(req);
      await exists(model, key);
      if (model === "movie") await references(req.validated);
      res.json(
        await db[model].update({
          where: { id: key },
          data: req.validated,
          include,
        }),
      );
    },
    remove: async (req, res) => {
      await db[model].delete({ where: { id: id(req) } });
      res.status(204).end();
    },
  };
}
const genre = crud("genre", countInclude),
  director = crud("director", countInclude),
  movie = crud("movie", movieInclude),
  review = crud("review");
movie.list = async (req, res) => {
  const q = req.query,
    p = pagination(q, [
      "q",
      "genreId",
      "directorId",
      "hasDirector",
      "minYear",
      "maxYear",
      "isShowing",
      "sort",
      "order",
      "minRating",
    ]);
  const where = {};
  if (q.q !== undefined) {
    const s = text(q.q, "q");
    where.OR = [
      { title: { contains: s, mode: "insensitive" } },
      { description: { contains: s, mode: "insensitive" } },
    ];
  }
  for (const f of ["genreId", "directorId"])
    if (q[f] !== undefined) where[f] = number(q[f], f);
  if (q.hasDirector !== undefined) {
    const b = choice(q.hasDirector, "hasDirector", ["true", "false"]);
    where.AND = [{ directorId: b === "true" ? { not: null } : null }];
  }
  if (q.isShowing !== undefined)
    where.isShowing =
      choice(q.isShowing, "isShowing", ["true", "false"]) === "true";
  const max = new Date().getFullYear() + 1;
  const lo =
      q.minYear === undefined
        ? undefined
        : number(q.minYear, "minYear", 1900, max),
    hi =
      q.maxYear === undefined
        ? undefined
        : number(q.maxYear, "maxYear", 1900, max);
  if (lo !== undefined && hi !== undefined && lo > hi)
    fail(400, "minYear exceeds maxYear", "minYear");
  if (lo !== undefined || hi !== undefined) where.year = { gte: lo, lte: hi };
  const sort = choice(
      q.sort,
      "sort",
      ["title", "year", "durationMin", "createdAt"],
      "createdAt",
    ),
    order = choice(q.order, "order", ["asc", "desc"], "desc");
  if (q.minRating !== undefined) {
    const minRating = number(q.minRating, "minRating", 1, 5);
    const groups = await db.review.groupBy({
      by: ["movieId"],
      _avg: { rating: true },
      having: { rating: { _avg: { gte: minRating } } },
    });
    where.id = { in: groups.map((group) => group.movieId) };
  }
  res.json(
    await list("movie", where, p, movieInclude, [
      { [sort]: order },
      { id: "asc" },
    ]),
  );
};
movie.get = async (req, res) => {
  const key = id(req);
  const row = await db.movie.findUnique({
    where: { id: key },
    include: movieInclude,
  });
  if (!row) fail(404, "Record not found");
  const result = await db.review.aggregate({
    where: { movieId: key },
    _avg: { rating: true },
  });
  res.json({ ...row, averageRating: result._avg.rating });
};
function nestedMovies(model, field) {
  return async (req, res) => {
    const key = id(req);
    await exists(model, key);
    res.json(
      await list(
        "movie",
        { [field]: key },
        pagination(req.query),
        movieInclude,
        { id: "asc" },
      ),
    );
  };
}
const reviews = async (req, res) => {
  const key = id(req);
  await exists("movie", key);
  const q = req.query,
    p = pagination(q, ["sort", "order"]);
  const sort = choice(q.sort, "sort", ["rating", "createdAt"], "createdAt"),
    order = choice(q.order, "order", ["asc", "desc"], "desc");
  res.json(
    await list("review", { movieId: key }, p, undefined, [
      { [sort]: order },
      { id: "asc" },
    ]),
  );
};
const createReview = async (req, res) => {
  const key = id(req);
  await exists("movie", key);
  res
    .status(201)
    .json(await db.review.create({ data: { ...req.validated, movieId: key } }));
};
module.exports = {
  genre,
  director,
  movie,
  review,
  genreMovies: nestedMovies("genre", "genreId"),
  directorMovies: nestedMovies("director", "directorId"),
  reviews,
  createReview,
};
