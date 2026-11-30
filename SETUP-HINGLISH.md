# TedBus: naye features aur setup

## Chalane ke steps
Zaroorat: Node.js 18.19+ (ya 20), aur MongoDB (local ya Atlas).

1. Backend
       cd frontend/server
       npm install
       cp .env.example .env      (Windows: copy .env.example .env)
   `.env` mein MONGO_URL, SESSION_SECRET aur ADMIN_EMAILS bharein.
   Purana database use karna hai to wahi connection string MONGO_URL mein daalein.
       npm start
2. Frontend (doosra terminal)
       cd frontend
       npm install
       npm start                 -> http://localhost:4200
3. Server tests:  cd frontend/server && npm test

Naya database ho to frontend/busdata.json aur routedata.json ka data MongoDB mein import karein
(collections: buses, routes; har bus ke `routes` field mein sahi route id ho).

## Google login
Code mein purana Google Client ID hai. Agar login na chale to apna OAuth Web Client ID banayein
(Authorized origin: http://localhost:4200) aur dono jagah badlein:
`.env` ka GOOGLE_CLIENT_ID aur `src/app/Component/navbar/navbar.component.ts`.

## Optional keys (.env)
| Feature | Key | Key na ho to |
|---|---|---|
| Email | RESEND_API_KEY, EMAIL_FROM | status "simulated", email nahi jata |
| Push | VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (`npx web-push generate-vapid-keys`) | push on nahi hoga |
| Live traffic, delay, route alerts | TOMTOM_API_KEY | OSRM route, bina traffic |

Map: Leaflet + OpenStreetMap. Free OSM/OSRM/Nominatim servers sirf demo ya kam traffic ke liye hain.

## Features aur niyam
- Community (/community): stories, tips, forum; topics routes/destinations/advice; 3 photos; likes,
  comments, WhatsApp/Facebook/X share, copy link. Post wahi kar sakta hai jo moderator se verified ho,
  admin ho, ya jiski ek journey puri ho. Comment aur like koi bhi logged-in user.
  3 alag users ki report par content apne aap hide hota hai. Popular score = likes x2 + comments x3.
- Moderation (/admin, sirf ADMIN_EMAILS): approve/remove, user verify, promotion bhejna,
  booking ka time badalna (passenger ko notification jati hai).
- Notifications (/notifications): confirm, cancel, schedule change, 24 ghante pehle reminder, offers.
  Promotions default OFF. Fail hone par 1, 2, 4, 8 minute baad retry; 5 koshish ke baad "failed".
  "sent" ka matlab provider ne message accept kiya, inbox delivery ki guarantee nahi.
  Booking notifications history mein hamesha dikhte hain, channel off ho tab bhi.
- Route planner (/planner): start, destination, stops (total 10 points), alternatives, compare, ETA,
  saved routes. Map har 3 minute mein refresh hota hai. Alternative route har baar nahi milta,
  khaskar stops ke saath. Saved route alert: server har 10 minute mein 20 routes baari se check karta hai;
  delay 10+ minute badalne par notification.
- Languages: English, Hindi, Marathi. Translation na ho to English. Choice browser aur account mein save.
  Navbar, search, bus list, booking form, trips aur naye pages ke main labels translate hote hain.
  Kuch purana text (offers, FAQ jawab, footer links, payment page), moderation page, kuch error
  messages aur users ka likha content translate nahi hota. Promotion ka text jaisa likha waisa jata hai.
- Dark mode: toolbar button; refresh ke baad bhi rehta hai.
- Reviews: sirf apni puri hui journey, 1-5 star, kam se kam 20 characters, ek booking par ek review,
  24 ghante tak edit. Trusted reviewer = 3+ published reviews, 5+ helpful votes, koi removed review nahi.

## Purane code mein badlav
- Login ab server par Google se verify hota hai. Pehle se logged-in users dobara login karein.
- Booking mein ab chuni hui travel date save hoti hai (pehle aaj ki date jati thi).
  Purane bookings ki date galat ho sakti hai.
- Beet chuki bus ya pehle se booked seat ki booking server reject karta hai.
  (Ek hi pal mein do requests ke liye database-level seat lock abhi nahi hai.)
- "Banglore" spelling theek ki, isse Bangalore route search nahi hota tha.
- Production build size limit 1 MB se 2 MB ki.
- Payment abhi bhi demo hai: "Pay With Stripe" se asli payment nahi hota, seedha booking banti hai.
  Fare bhi browser se aata hai; asli payment jodne se pehle server par calculate karein.

## Review feature test karna
Past date ki booking app se nahi ban sakti. Test ke liye ek booking banayein, phir MongoDB mein uski
`departureDetails.date` purani date kar dein. My Trips mein "Write a review" button aa jayega.

## Security
Database URL aur saari keys sirf `frontend/server/.env` mein rakhein. Yeh file GitHub par na daalein.
`MONGO_URL` na ho to server local MongoDB (mongodb://127.0.0.1:27017/tedbus) use karta hai.
