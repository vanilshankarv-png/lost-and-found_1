# Lost and Found Portal

A full-stack MERN project for posting lost and found items, searching across them, and managing claim requests.

## Tech Stack

- Backend: Node.js, Express, MongoDB, Mongoose
- Frontend: React + Vite, React Router, Axios, Tailwind CSS
- Authentication: JWT + bcrypt

## Folder Structure

```text
lost and found portal/
├─ server/
│  ├─ config/
│  ├─ controllers/
│  ├─ middleware/
│  ├─ models/
│  ├─ routes/
│  ├─ tests/
│  ├─ utils/
│  ├─ .env.example
│  ├─ package.json
│  └─ server.js
├─ client/
│  ├─ src/
│  ├─ package.json
│  └─ vite.config.js
├─ README.md
└─ shankar
```

## Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas connection string or local MongoDB instance

## Backend Setup

1. Go to the server folder:

```bash
cd "lost and found portal/server"
```

2. Copy the environment example file:

```bash
cp .env.example .env
```

3. Update the values in `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/lost-found-portal
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

4. Install dependencies:

```bash
npm install
```

5. Start the API:

```bash
npm run dev
```

The API will be available at `http://localhost:5000`.

## Frontend Setup

1. Go to the client folder:

```bash
cd ../client
```

2. Install the frontend dependencies:

```bash
npm install
```

3. Start the Vite app:

```bash
npm run dev
```

4. Open the local URL shown in the terminal, usually:

```text
http://localhost:5173
```

## API Table

| # | Method | Endpoint | Auth | Notes |
|---|---|---|---|---|
| 1 | POST | /api/auth/register | Public | Create a user |
| 2 | POST | /api/auth/login | Public | Returns JWT |
| 3 | GET | /api/auth/me | Yes | Current user profile |
| 4 | POST | /api/items | Yes | Create item |
| 5 | GET | /api/items | Yes | Paginated list |
| 6 | GET | /api/items/:id | Yes | Single item |
| 7 | PUT | /api/items/:id | Yes | Owner only |
| 8 | DELETE | /api/items/:id | Yes | Owner only |
| 9 | POST | /api/items/:id/claim | Yes | Claim an item |
| 10 | POST | /api/claims | Yes | Create claim |
| 11 | GET | /api/claims | Yes | Claims for user or own items |
| 12 | GET | /api/claims/:id | Yes | Claim detail |
| 13 | PUT | /api/claims/:id | Yes | Claimant or owner update |
| 14 | DELETE | /api/claims/:id | Yes | Claimant only |
| 15 | GET | /api/items/search?q= | Yes | Text search, paginated |
| 16 | PATCH | /api/items/:id/resolved | Yes | Owner only |
| 17 | GET | /api/items/mine | Yes | Items posted by me |

## Authentication

All protected routes require a bearer token:

```http
Authorization: Bearer <token>
```

## Security Notes

- Helmet is enabled for HTTP header hardening.
- Rate limiting is enabled to reduce brute-force and abuse traffic.
- Protected routes validate JWTs and ownership before releasing user-specific data.

## Testing

Run the backend testss:

```bash
cd "lost and found portal/server"
npm test
```

## Production Notes

- Keep `.env` out of version control.
- Set `CLIENT_URL` to the deployed frontend origin in production.
- Use MongoDB Atlas and deploy the API/React frontend separately.

## Deployment

### 1. MongoDB Atlas

1. Sign in to MongoDB Atlas and create a free shared cluster.
2. In **Database Access**, create a database user and save its username and password.
3. In **Network Access**, add `0.0.0.0/0` so Render can connect. This permits access from any IP, so use a strong database password and restrict the rule later when your hosting IP strategy allows it.
4. Select **Connect > Drivers**, choose Node.js, and copy the connection string.
5. Replace the placeholders in the connection string and use it as the Render `MONGO_URI` value. URL-encode special characters in the database password.

### 2. Deploy the API to Render

Create a new **Web Service** from the repository and use:

| Render setting | Value |
|---|---|
| Root Directory | `lost and found portal/server` |
| Build Command | `npm install` |
| Start Command | `npm start` |

Add these environment variables in Render. Do not include surrounding quotes:

| Variable | Value |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random production secret |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | Final Vercel or Netlify URL, for example `https://your-app.vercel.app` |
| `PORT` | Leave unset; Render provides it automatically |

After deployment, copy the Render service URL, for example `https://lost-found-api.onrender.com`.

### 3. Deploy the React app

Use either Vercel or Netlify. The frontend's Axios client expects the `/api` suffix, so set the API URL to the Render URL plus `/api`.

#### Vercel

1. Import the repository.
2. Set the project root directory to `client`.
3. Set **Build Command** to `npm run build`.
4. Set **Output Directory** to `dist`.
5. Add `VITE_API_URL=https://lost-found-api.onrender.com/api`.
6. Deploy. The included `client/vercel.json` rewrites browser routes to the SPA entry point.
7. Copy the final Vercel URL into Render's `CLIENT_URL`, then redeploy the API if necessary.

#### Netlify

1. Add a new site from the repository.
2. Set the base directory to `client`.
3. Set the build command to `npm run build`.
4. Set the publish directory to `dist`.
5. Add `VITE_API_URL=https://lost-found-api.onrender.com/api`.
6. Deploy. The included `client/netlify.toml` handles React Router refreshes.
7. Copy the final Netlify URL into Render's `CLIENT_URL`, then redeploy the API if necessary.

### 4. Deployment smoke-test checklist

- Open the deployed frontend directly and refresh `/login`.
- Register a new account and confirm a token is returned.
- Log in and refresh a protected route; the session should remain valid.
- Confirm the browser sends requests to the Render URL with `/api` exactly once.
- Create an item and verify it appears in the paginated list.
- Search for the item and test the type/status filters.
- Open an item detail page and refresh it directly.
- Log in as a second user and verify they cannot edit, delete, or resolve the first user's item.
- Submit a claim, then approve or reject it as the item owner.
- Confirm a stranger cannot read another user's private claim.
- Call the Render `/api/health` endpoint and confirm it returns HTTP 200.
- Verify an invalid frontend origin does not receive CORS permission.
- Wait for the Render service to sleep, then make the first request again; the free tier may take about a minute to wake up.
