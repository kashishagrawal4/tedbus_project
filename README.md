# TedBus

TedBus is a MEAN stack bus booking application inspired by [RedBus](https://www.redbus.in/). Users can search bus routes, book tickets and manage their bookings.

## Features

**Base project:** bus search, seat selection, booking, Google sign-in, user profile and trips.

**Newly added:**

- **Travel community:** stories, tips, photos, discussion forums, likes, comments, social sharing, reporting and moderation
- **Notifications:** email and push (API keys required), booking and cancellation alerts, schedule changes, reminders, preferences, retries and history
- **Route planner:** interactive map, multiple stops, alternative routes (when available), comparison and saved routes. Live traffic needs a TomTom API key.
- **Languages:** English, Hindi and Marathi with English fallback (some older text is not yet translated)
- **Dark mode:** the selected theme is saved
- **Ratings and reviews:** completed journeys only, one review per booking, editable for 24 hours, trusted reviewer highlight

## Tech Stack

- **Frontend:** Angular 17, Angular Material, Tailwind CSS, Leaflet
- **Backend:** Node.js, Express, MongoDB, Mongoose

## Getting Started

You need Node.js 18.19+ (or 20) and MongoDB.

Backend (runs on http://localhost:5000):

```bash
cd frontend/server
npm install
cp .env.example .env   # Windows: copy .env.example .env
npm start
```

Frontend, in a second terminal (runs on http://localhost:4200):

```bash
cd frontend
npm install
npm start
```

Server tests:

```bash
cd frontend/server
npm test
```

For database data, API keys, Google login and known limitations, see [SETUP-HINGLISH.md](SETUP-HINGLISH.md).

## Note

Payment is a demo only. No real payment is processed.

## Author

Kashish

## Credits

- Internship mentor: girishmaharana42@gmail.com
- Design inspiration: [RedBus](https://www.redbus.in/)
