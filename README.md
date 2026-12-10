# StageSpot

StageSpot is a marketplace for booking creative rooms by the hour: rehearsal spaces, exhibition galleries, and small theaters. Artists describe what they need, compare rooms on a map, and leave with a door PIN. Hosts publish a room and see who is coming.

Finding a room for a band call, a one-night opening, or a short run usually means a chain of messages. StageSpot puts the catalog, the clock, and the payment in one place.

## Features

- Accounts for two roles: **artists** book rooms, **hosts** publish them.
- Password hashing with bcrypt and session tokens with JWT.
- Space catalog with category filters and a geospatial search (`$near`, within a chosen distance).
- Interactive map (Leaflet) with popups that open the room.
- Room page with a live price quote, overlap checks, and Stripe Checkout.
- A 4-digit door PIN generated when the booking is confirmed.
- AI match: describe the event and `gpt-4o-mini` recommends rooms from the real catalog.
- Image upload to Cloudinary, or plain image URLs when Cloudinary is not configured.
- Seed script with eight real venues in Milan, Rome, Florence, and Bologna. Rehearsal prices follow the rooms' public hourly rates. Theater and gallery hourly prices are demo rates for the booking flow.

Stripe, Cloudinary, and OpenAI are optional for a local demo. The booking flow, uploads-by-URL, and a keyword search still work without those keys. The integration code for each service is complete.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, Leaflet, plain CSS |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB Atlas |
| Auth | JWT, bcryptjs |
| Payments | Stripe Checkout |
| Media | Multer, Cloudinary |
| Assistant | OpenAI `gpt-4o-mini` |

The repo is a small monorepo: `client/` is the React app, `server/` is the API. JavaScript only, ES modules throughout.

## Architecture

```
client (Vite, port 5173)
  → Axios + JWT  →  server (Express, port 5000)
                         → MongoDB (users, spaces, bookings)
                         → Stripe Checkout
                         → Cloudinary
                         → OpenAI
```

A booking is saved as `PENDING` only after the API checks that the room is free. Confirmed bookings block that time slot. An unfinished checkout blocks it for 30 minutes, then the slot opens again. The price is calculated on the server from `pricePerHour` and the requested times. The browser shows the same math before submit, but it is not trusted.

## Project structure

```
client/                 React app
  src/components/       Navbar, map, space card, AI search
  src/context/          Auth state
  src/pages/            Home, room, booking, dashboard, auth
  src/services/api.js   Axios instance and JWT interceptor
server/
  src/config/           Environment and MongoDB connection
  src/controllers/      Auth, spaces, bookings, AI match
  src/models/           User, Space, Booking
  src/routes/           /api/auth, /api/spaces, /api/bookings, /api/ai
  src/seed.js           Demo users and eight rooms
```

## Getting started

You need Node.js 18 or newer and a MongoDB Atlas cluster (the free tier is enough).

```bash
# from the repository root
npm run install:all

cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` and set at least:

- `MONGO_URI` — Atlas connection string for a database named `stagespot`
- `JWT_SECRET` — a long random string (`openssl rand -base64 32`)

Then load the demo data and start both apps, in two terminals:

```bash
npm run seed --prefix server
npm run dev --prefix server
```

```bash
npm run dev --prefix client
```

Open [http://localhost:5173](http://localhost:5173). The API listens on [http://localhost:5000](http://localhost:5000).

### Demo accounts

Created by `npm run seed`. The seed wipes users, spaces, and bookings in that database before inserting these.

| Role | Email | Password |
| --- | --- | --- |
| Artist | artist@stagespot.dev | StageSpot123 |
| Host | host@stagespot.dev | StageSpot123 |

## Environment variables

Documented again in `server/.env.example` and `client/.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Signs login tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime, default `7d` |
| `PORT` | No | API port, default `5000` |
| `CLIENT_URL` | No | CORS origin and Stripe return URL |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | File uploads. Without them, publish a room with image URLs |
| `STRIPE_SECRET_KEY` | No | Real Checkout. Without it, confirmation skips the card form |
| `OPENAI_API_KEY` | No | `gpt-4o-mini` recommendations. Without it, search uses keywords |
| `VITE_API_URL` | No | Client API base, default `http://localhost:5000/api` |

Use a Stripe **test** key (`sk_test_...`) while developing. Card `4242 4242 4242 4242` completes a test payment.

## API

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an artist or host |
| `POST` | `/api/auth/login` | Public | Return a JWT |
| `GET` | `/api/auth/me` | User | Current account |
| `GET` | `/api/spaces` | Public | List rooms. Query: `category`, `q`, `lat`, `lng`, `distance` (km) |
| `GET` | `/api/spaces/:id` | Public | One room |
| `GET` | `/api/spaces/mine` | Host | Rooms owned by the logged-in host |
| `POST` | `/api/spaces` | Host | Create a room. JSON with image URLs, or multipart field `images` |
| `POST` | `/api/bookings` | User | Check overlap, price the slot, start Stripe Checkout |
| `GET` | `/api/bookings/my-bookings` | User | Artist: own bookings. Host: bookings on their rooms |
| `POST` | `/api/bookings/confirm/:id` | Owner | Confirm and generate the 4-digit PIN |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel and free the slot |
| `POST` | `/api/ai/match` | Public | Body `{ "prompt": "..." }`. Recommends up to three rooms |

Categories are stored as `SALA_PROVA`, `SPAZIO_ESPOSITIVO`, and `TEATRO`. The interface shows them as Rehearsal room, Exhibition space, and Theater. Coordinates are GeoJSON: `[longitude, latitude]`.

## Scripts

| Command | Where | What |
| --- | --- | --- |
| `npm run dev` | `server/` | API with nodemon |
| `npm run seed` | `server/` | Reset and insert demo data |
| `npm start` | `server/` | API without nodemon |
| `npm run dev` | `client/` | Vite dev server |
| `npm run build` | `client/` | Production build in `client/dist` |

## Notes for reviewers

- Overlap rule: a request conflicts when an existing booking starts before the request ends **and** ends after the request starts. `CONFIRMED` bookings always count. `PENDING` bookings count for 30 minutes.
- The door PIN is created in `POST /api/bookings/confirm/:id`, after Stripe reports `paid` (or immediately in local demo mode).
- Cancelling a paid booking frees the calendar slot. It does not refund the Stripe charge.
- The AI route sends the current catalog to the model and drops any id that is not in the database, so the assistant cannot invent a room.
