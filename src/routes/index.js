const router = require("express").Router();
const c = require("../controllers/api");
const { wrap } = require("../middleware/errors");
const { validate } = require("../middleware/validate");
for (const [path, model] of [
  ["genres", "genre"],
  ["directors", "director"],
  ["movies", "movie"],
]) {
  const a = c[model];
  router.get("/" + path, wrap(a.list));
  router.get("/" + path + "/:id", wrap(a.get));
  router.post("/" + path, validate(model), wrap(a.create));
  router.patch("/" + path + "/:id", validate(model), wrap(a.update));
  router.delete("/" + path + "/:id", wrap(a.remove));
}
router.get("/genres/:id/movies", wrap(c.genreMovies));
router.get("/directors/:id/movies", wrap(c.directorMovies));
router.get("/movies/:id/reviews", wrap(c.reviews));
router.post("/movies/:id/reviews", validate("review"), wrap(c.createReview));
router.patch("/reviews/:id", validate("review"), wrap(c.review.update));
router.delete("/reviews/:id", wrap(c.review.remove));
module.exports = router;
