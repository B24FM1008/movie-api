require("dotenv").config();
const db = require("../src/db");
const genres = ["Science Fiction", "Drama", "Action", "Animation", "Thriller"];
const directors = [
  ["Christopher Nolan", 1970],
  ["Steven Spielberg", 1946],
  ["James Cameron", 1954],
  ["Hayao Miyazaki", 1941],
  ["Denis Villeneuve", 1967],
  ["Ridley Scott", 1937],
];
const films = [
  ["Inception", 2010, 148, 0, 0],
  ["Interstellar", 2014, 169, 0, 0],
  ["Dunkirk", 2017, 106, 1, 0],
  ["The Dark Knight", 2008, 152, 2, 0],
  ["Oppenheimer", 2023, 180, 1, 0],
  ["Jurassic Park", 1993, 127, 0, 1],
  ["Jaws", 1975, 124, 4, 1],
  ["E.T.", 1982, 115, 0, 1],
  ["Schindler’s List", 1993, 195, 1, 1],
  ["Avatar", 2009, 162, 0, 2],
  ["Titanic", 1997, 194, 1, 2],
  ["Aliens", 1986, 137, 2, 2],
  ["Terminator 2", 1991, 137, 2, 2],
  ["Spirited Away", 2001, 125, 3, 3],
  ["My Neighbor Totoro", 1988, 86, 3, 3],
  ["Princess Mononoke", 1997, 134, 3, 3],
  ["Howl’s Moving Castle", 2004, 119, 3, 3],
  ["Dune", 2021, 155, 0, 4],
  ["Arrival", 2016, 116, 0, 4],
  ["Prisoners", 2013, 153, 4, 4],
  ["Gladiator", 2000, 155, 2, 5],
  ["Alien", 1979, 117, 4, 5],
  ["The Matrix", 1999, 136, 0, null],
  ["Toy Story", 1995, 81, 3, null],
  ["The Shawshank Redemption", 1994, 142, 1, null],
];
async function main() {
  await db.$transaction(
    async (tx) => {
      await tx.review.deleteMany();
      await tx.movie.deleteMany();
      await tx.director.deleteMany();
      await tx.genre.deleteMany();
      const gs = [],
        ds = [],
        ms = [];
      for (const name of genres)
        gs.push(await tx.genre.create({ data: { name } }));
      for (const [name, birthYear] of directors)
        ds.push(await tx.director.create({ data: { name, birthYear } }));
      for (const [title, year, durationMin, g, d] of films)
        ms.push(
          await tx.movie.create({
            data: {
              title,
              year,
              durationMin,
              genreId: gs[g].id,
              directorId: d === null ? null : ds[d].id,
              isShowing: year >= 2020,
            },
          }),
        );
      for (let i = 0; i < 60; i++)
        await tx.review.create({
          data: {
            movieId: ms[i % 25].id,
            authorName: ["Alex", "Taylor", "Jordan"][Math.floor(i / 25)],
            rating: (i % 5) + 1,
            comment: "Sample review for " + ms[i % 25].title,
          },
        });
    },
    { timeout: 30000 },
  );
  console.log("Seeded 5 genres, 6 directors, 25 movies, 60 reviews");
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
