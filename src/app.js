require("dotenv").config();
const express = require("express"),
  fs = require("fs"),
  path = require("path"),
  yaml = require("yaml"),
  swagger = require("swagger-ui-express");
const { notFound, errorHandler } = require("./middleware/errors");
const app = express();
app.use(require("./middleware/logger"));
app.use(express.json());
app.get("/health", (req, res) => res.json({ status: "ok" }));
const spec = yaml.parse(
  fs.readFileSync(path.join(__dirname, "../openapi.yaml"), "utf8"),
);
app.use("/docs", swagger.serve, swagger.setup(spec));
app.use(require("./routes"));
app.use(notFound);
app.use(errorHandler);
if (require.main === module)
  app.listen(process.env.PORT || 3000, () =>
    console.log(`API: http://localhost:${process.env.PORT || 3000}/docs`),
  );
module.exports = app;
