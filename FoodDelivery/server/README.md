# Foondo Backend

Lightweight Express backend that connects to MySQL. It creates basic tables on startup and exposes endpoints for auth, users, restaurants, and orders.

Usage

1. Edit `.env` with your MySQL host and credentials.
2. Install dependencies and start the server:

```bash
cd server
npm install
npm start
```

Default server runs on `http://localhost:3000`.

Provided credentials are already populated in `.env`, but `DB_HOST` must point to your actual MySQL server (for example your hosting provider MySQL hostname).

Troubleshooting

- If startup shows `ECONNREFUSED 127.0.0.1:3306`, it means no MySQL is running at localhost.
- Set `DB_HOST` to your provider's MySQL host and restart.
