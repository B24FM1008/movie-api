# BED411 — Movie API

Student: Мөнхмөрөн
Student code: B24FM1008
Topic: Movie (digit 8)

## Setup (Windows, macOS or Linux)

Install Node.js 22 LTS and PostgreSQL, optionally pgAdmin and Postman. Open a terminal in this folder. In pgAdmin, connect to your PostgreSQL server and use the Query Tool on the postgres database to execute `CREATE DATABASE movie_api;` (once only).

1. `npm install`
2. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell, or `cp .env.example .env` on macOS/Linux). Replace YOUR_PASSWORD with your PostgreSQL password; adjust username/port if needed. URL-encode special characters in the password.
3. `npm run generate`
4. `npm run migrate`
5. `npm run seed`
6. `npm start`
7. Open http://localhost:3000/docs and http://localhost:3000/health.

`npx prisma studio` opens a database browser. Run `npm run dev` for automatic restart on edits. The seed resets ALL four tables, including user-created records; use only on the assignment development database. IDs may change after reseeding. Use GET lists to find current IDs.

## Design

Genre 1:N Movie: Restrict prevents deleting a genre still used by a movie. Move or delete its movies first. Director 1:N Movie: SetNull preserves films when a director is removed because the director is optional. Movie 1:N Review: Cascade removes reviews that would have no meaning without a movie. The unique pair (movieId, authorName) prevents duplicate reviews even under concurrent requests. PostgreSQL enforces these rules, not merely JavaScript.

The route layer maps URLs to middleware and controllers. The controllers call Prisma. Validation rejects unknown fields, blank strings, invalid numbers and types. The central error handler translates database errors. Lists return data and meta; total is calculated with the same filters. Review authorName is immutable on PATCH to match the required response contract (no 409 for review PATCH). isShowing defaults to false when omitted. All optional text and directorId can be cleared with null.

## Test

Import postman_collection.json into Postman. Run the full collection in order using Collection Runner; it stores IDs of the records it creates. All requests target localhost:3000 by default. Run twice if desired. The collection cleans up its own demo records when all requests succeed. It contains 46 requests, including intentional error cases, and verifies SetNull and Cascade. The 21 resource routes are documented in Swagger; /health is an additional setup route.

## Known limitations

No authentication or deployment configuration (not required). Review identity is an exact, case-sensitive name, not a verified user account. Seed intentionally replaces development data and leaves three director relationships unknown for demonstration. Verify the updated bonus features and integration tests locally before submission. Do not publish .env.

## Bonus features

`GET /movies/:id` includes `averageRating`, calculated using Prisma `aggregate`. Movies without reviews return null. `GET /movies?minRating=4` filters by the average rating using `groupBy` and `having`. The threshold must be an integer from 1 to 5. Movies without reviews are excluded when this filter is active. Filtering occurs before pagination.

## AI assistance

ChatGPT assisted with initial source code generation, documentation, debugging and implementation guidance. The student configured PostgreSQL, tested the original implementation using Swagger and Postman, and verified a fresh Git clone. The merged bonus version requires local retesting.

## Local unit tests

Run `npm test` with Node.js 22. Six tests verify validation, pagination and centralized error mapping without connecting to PostgreSQL. These do not replace the Postman integration tests.
