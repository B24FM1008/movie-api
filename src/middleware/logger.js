module.exports = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () =>
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${Number(process.hrtime.bigint() - start) / 1e6} ms`,
    ),
  );
  next();
};
