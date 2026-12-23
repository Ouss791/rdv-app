# RDV App

Appointment booking with NestJS and MongoDB.

## Setup
Needs Node 24.9+ and MongoDB.

    npm install
    cp .env.example .env    # then set a long random JWT_SECRET
    npm run start:dev

- App: http://localhost:3000/ui/
- API docs: http://localhost:3000/docs

Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

First admin: create an account in the app, then set its `role` to `admin` in MongoDB Compass.

Opening hours use the server's time zone. Without any, bookings are accepted at any time.
