# BloodBondhu Server

Express + TypeScript backend for the BloodBondhu blood donation application.

## Requirements

- Node.js 20.11 or newer
- npm
- MongoDB Atlas database

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

3. Replace `MONGODB_URI` in `.env` with your MongoDB Atlas connection string. Set `CLIENT_ORIGIN` to the client app origin.

4. Start the development server:

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — development server with automatic restart
- `npm run typecheck` — TypeScript type checking
- `npm run build` — compile TypeScript into `dist/`
- `npm start` — run the compiled production server

## Health endpoint

`GET http://localhost:5000/api/health`

Returns HTTP 200 when MongoDB is connected and HTTP 503 when the database is unavailable.

## Environment variables

See `.env.example`. Never commit `.env` or expose server secrets in the client repository.

## Repository separation

This repository contains backend code only. The Next.js frontend lives in the separate `bloodbondhu-client` repository.
