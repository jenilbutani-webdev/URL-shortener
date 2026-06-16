# URL Shortener — Node.js + Express + MongoDB

**Shortly** — A fast, minimal URL shortener built with Node.js, Express & MongoDB.
Shorten links in seconds, track every click with analytics, set custom aliases, add password protection, expiry dates, and click limits. Dark-themed with analytics, custom aliases, password protection, and expiry.

## Features
- Shorten any URL
- Custom alias (e.g. `localhost:3000/my-link`)
- Click tracking with analytics
- Per-link stats: clicks over time, referrers, mobile %
- Password-protected links
- Expiry date + max clicks limit
- Filter & search dashboard

## How to Run the Project.

### 1. Install dependencies
```bash
npm install
```

### 2. Set the MongoDB URI in the `.env` file
```
MONGODB_URI=mongodb://localhost:27017/urlshortener
PORT=3000
BASE_URL=http://localhost:3000
```

### 3. MongoDB should be running locally
```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu/Linux
sudo systemctl start mongod

# Windows - Start MongoDB using MongoDB Compass or mongod.exe
```

### 4. Start the Server
```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

### 5. Open in Browser
```
http://localhost:3000
```

