# Beyond Sight — Lab 6

## Run the backend
*Open a terminal:*
```bash
    cd server
    npm install
```
*Copy `.env.example` to `.env`, then fill in your own keys. Set JWT_SECRET to a long random value:*
```env
    HF_TOKEN=hf_your_token_here
    ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
    ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
    ELEVENLABS_MODEL_ID=eleven_flash_v2_5
    PORT=3000
```
*Start the backend:*
```bash
    npm run dev
```

## Run the website
*Open a second terminal in the project root:*
```bash
npm install
npm run dev
```
Open the Vite address `http://localhost:5173`.

## API endpoints
- `GET /api/status` — backend status
- `GET /api/items` and `GET /api/items/:id` — resources
```
    fetch('/api/items')
        .then(response => response.json())
        .then(data => console.log(data));
```
- `POST /api/items` — create resource
```
    fetch('/api/items', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            name: 'Test item',
            description: 'Testing POST'
        })
    })
    .then(response => response.json())
    .then(data => console.log(data));
```
- `PUT /api/items/:id` — replace editable resource fields
```
    fetch('/api/items/1', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            name: 'Updated item',
            description: 'Updated description'
        })
    })
    .then(response => response.json())
    .then(data => console.log(data));
```
- `PATCH /api/items/:id` — partially update resource fields
```
    fetch('/api/items/1', {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            name: 'New name'
        })
    })
    .then(response => response.json())
    .then(data => console.log(data));
```
- `DELETE /api/items/:id` — delete resource
```
    fetch('/api/items/1', {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => console.log(data))
    .catch(error => console.error(error));
```
- `GET /api/books/random` — Open Library random book
- `GET /api/ai/elevenlabs-status` — checks the ElevenLabs API key and shows the current character quota
- `POST /api/ai/read-aloud` — optional image analysis with Hugging Face and text-to-speech with ElevenLabs
- `POST /api/ai/transcribe` — microphone recording transcription with ElevenLabs

Never commit `server/.env` or share API keys publicly. The `.env` file is ignored by Git.

## ElevenLabs troubleshooting

Press **Check ElevenLabs connection**.
The page will show the API plan and character quota. If the request fails, the page now shows the actual category of error instead of one generic message:

- `401` — the API key is invalid/disabled, or it is missing the permission required by the endpoint. The quota check needs `User: Read`.
- `402` — no API credits are available for the request.
- `403` — the plan or API key does not allow the requested feature.
- `422` — check the voice ID or model ID.
- `429` — the usage or rate limit was reached.

The default speech model is `eleven_flash_v2_5`.


## SQL registration and login

The project uses **SQLite**. It is a small SQL database stored in one file. You do not need to install or run a separate database server. The file `server/beyond_sight.db` is created automatically when the backend starts.

1. In `server`, run `npm install` to install Express, SQLite, password hashing and JWT packages.
2. Copy `.env.example` to `.env` and set `JWT_SECRET` to a long random secret. Keep `.env` private.
3. Start the backend with `npm run dev`.
4. Open `register.html`, create an account, then sign in through `login.html`.

### Authentication routes
- `POST /api/auth/register` — creates a user in the SQL `users` table. The password is saved as a bcrypt hash, not as plain text.
- `POST /api/auth/login` — checks the email and password and returns a JWT token.
- `GET /api/auth/me` — protected route; returns the current user's profile when a valid Bearer token is sent.

### Protected resource routes
- `POST /api/items`
- `PUT /api/items/:id`
- `PATCH /api/items/:id`
- `DELETE /api/items/:id`

The browser stores the login token in `localStorage` and sends it in the `Authorization: Bearer <token>` header when creating, editing or deleting resources. If the token is missing or expired, the server returns `401`.

### Test login
1. Register a new account.
2. Log in with the same email and password.
3. Try to create or delete a resource while logged in — it should work.
4. Remove `beyondSightToken` from browser local storage and try again — the server should return `401 Please log in first.`
5. Try an incorrect password — the server should return `401`.

The SQL table is created automatically by `server/database.js`. Its main columns are `id`, `full_name`, `email`, `password_hash`, `birthday`, `topic`, and `role`.
