const express = require('express');
const { items } = require('./data');
const { validateItem } = require('./validators');
const db = require('./database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '15mb' }));

// Check the JWT sent by the browser in the Authorization header.
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in first.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Your session is invalid or expired. Please log in again.' });
  }
}

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello' });
});

app.get('/api/status', (req, res) => {
  res.json({ status: 'ok' });
});

// AUTH: create a new account and save it in SQLite.
app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, email, password, birthday, topic } = req.body || {};

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' });
    }
    if (typeof fullName !== 'string' || fullName.trim().length > 100) {
      return res.status(400).json({ message: 'Name must be 1–100 characters.' });
    }
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Password must contain at least 8 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Never save the original password. Save only its secure hash.
    const passwordHash = await bcrypt.hash(password, 10);
    const result = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, birthday, topic)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      fullName.trim(),
      cleanEmail,
      passwordHash,
      typeof birthday === 'string' ? birthday : '',
      typeof topic === 'string' ? topic : ''
    );

    return res.status(201).json({
      message: 'Registration successful. You can now log in.',
      user: { id: result.lastInsertRowid, fullName: fullName.trim(), email: cleanEmail }
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    return res.status(500).json({ message: 'Could not create the account.' });
  }
});

// AUTH: check email and password, then return a JWT.
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    const passwordIsCorrect = await bcrypt.compare(password, user.password_hash);
    if (!passwordIsCorrect) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ message: 'Could not log in.' });
  }
});

// Protected test route: only a logged-in user can access their profile.
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT id, full_name, email, role FROM users WHERE id = ?').get(req.user.userId);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.json({
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role
  });
});

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET. Add it to server/.env before starting the server.');
  process.exit(1);
}


// GET: return all resources. Optional search filters the list.
app.get('/api/items', (req, res) => {
  const search = String(req.query.search || '').toLowerCase().trim();
  const foundItems = items.filter((item) => {
    const text = `${item.title} ${item.category} ${item.description}`.toLowerCase();
    return text.includes(search);
  });
  res.json(foundItems);
});

// GET: return one resource by ID.
app.get('/api/items/:id', (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: 'Resource ID must be a positive integer.' });
  }
  const item = items.find((currentItem) => currentItem.id === itemId);
  if (!item) return res.status(404).json({ message: 'Resource not found.' });
  res.json(item);
});

// POST: create a resource after validation.
app.post('/api/items', authenticateToken, (req, res) => {
  const validationError = validateItem(req.body);
  if (validationError) return res.status(400).json({ message: validationError });

  const newItem = {
    id: Date.now(),
    title: req.body.name.trim(),
    category: typeof req.body.category === 'string' && req.body.category.trim()
      ? req.body.category.trim() : 'Other',
    description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
    status: 'Useful',
  };
  items.push(newItem);
  res.status(201).json(newItem);
});

// PUT: replace the editable fields of an existing resource.
app.put('/api/items/:id', authenticateToken, (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: 'Resource ID must be a positive integer.' });
  }
  const item = items.find((currentItem) => currentItem.id === itemId);
  if (!item) return res.status(404).json({ message: 'Resource not found.' });

  const validationError = validateItem(req.body);
  if (validationError) return res.status(400).json({ message: validationError });

  item.title = req.body.name.trim();
  item.category = typeof req.body.category === 'string' && req.body.category.trim()
    ? req.body.category.trim() : 'Other';
  item.description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  res.json(item);
});


// PATCH: update only the supplied fields of an existing resource.
app.patch('/api/items/:id', authenticateToken, (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: 'Resource ID must be a positive integer.' });
  }
  const item = items.find((currentItem) => currentItem.id === itemId);
  if (!item) return res.status(404).json({ message: 'Resource not found.' });
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ message: 'A JSON object is required.' });
  }
  if ('name' in req.body) {
    if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 100) {
      return res.status(400).json({ message: 'Name must contain 1–100 characters.' });
    }
    item.title = req.body.name.trim();
  }
  if ('category' in req.body) {
    if (typeof req.body.category !== 'string') return res.status(400).json({ message: 'Category must be text.' });
    item.category = req.body.category.trim() || 'Other';
  }
  if ('description' in req.body) {
    if (typeof req.body.description !== 'string' || req.body.description.length > 500) {
      return res.status(400).json({ message: 'Description must be text with 500 characters or fewer.' });
    }
    item.description = req.body.description.trim();
  }
  return res.json(item);
});

// DELETE: remove a resource by ID.
app.delete('/api/items/:id', authenticateToken, (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ message: 'Resource ID must be a positive integer.' });
  }
  const itemIndex = items.findIndex((item) => item.id === itemId);
  if (itemIndex === -1) return res.status(404).json({ message: 'Resource not found.' });
  items.splice(itemIndex, 1);
  res.json({ message: 'Resource deleted.', id: itemId });
});


// PART 2: OPEN LIBRARY

let eyeBooksCache = [];
let eyeBooksCacheTime = 0;

const CACHE_DURATION = 5 * 60 * 1000;

// Search queries. If one returns no books, try the next one.
const BOOK_SEARCHES = [
  'subject:ophthalmology',
  'subject:"Eye Diseases"',
  'subject:optometry'
];

app.get('/api/books/random', async (req, res) => {
  try {
    const now = Date.now();

    // Use cached books if the cache is still valid.
    const cacheIsValid =
      eyeBooksCache.length > 0 &&
      now - eyeBooksCacheTime < CACHE_DURATION;

    if (!cacheIsValid) {
      let foundBooks = [];

      // Try each search query until books are found.
      for (const searchQuery of BOOK_SEARCHES) {
        const params = new URLSearchParams({
          q: searchQuery,
          fields: 'key,title,author_name,first_publish_year,cover_i',
          limit: '100',
          sort: 'random'
        });

        const apiUrl =
          `https://openlibrary.org/search.json?${params}`;

        console.log('Open Library search:', searchQuery);

        const response = await fetch(apiUrl, {
          headers: {
            'User-Agent': 'BeyondSightEducationalProject/1.0'
          },
          signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
          const errorText = await response.text();

          console.error(
            'Open Library HTTP error:',
            response.status,
            errorText
          );

          continue;
        }

        const data = await response.json();

        foundBooks = (data.docs || [])
          .filter(book => book.key && book.title)
          .map(book => ({
            title: book.title,
            authors: book.author_name || [],
            year: book.first_publish_year || null,

            coverUrl: book.cover_i
              ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`
              : null,

            openLibraryUrl:
              `https://openlibrary.org${book.key}`
          }));

        if (foundBooks.length > 0) {
          break;
        }
      }

      if (foundBooks.length === 0) {
        console.error('Open Library returned no books.');

        return res.status(404).json({
          message: 'No ophthalmology books were found.'
        });
      }

      eyeBooksCache = foundBooks;
      eyeBooksCacheTime = Date.now();
    }

    // Choose a random book.
    const randomIndex = Math.floor(
      Math.random() * eyeBooksCache.length
    );

    const book = eyeBooksCache[randomIndex];

    res.json({
      ...book,

      authors: book.authors.length
        ? book.authors
        : ['Author information unavailable'],

      year: book.year || 'Publication year unavailable'
    });

  } catch (error) {
    console.error('Open Library error:', error);

    if (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError'
    ) {
      return res.status(504).json({
        message: 'Open Library request timed out.'
      });
    }

    res.status(502).json({
      message: 'Could not connect to Open Library.',
      details: error.message
    });
  }
});


// Part 3: AI accessibility tools.
// API keys stay on the server and are never sent to the browser.

function getElevenLabsError(status, data) {
  const detail = data?.detail || data;
  const providerMessage = detail?.message || detail?.detail || '';
  const providerStatus = detail?.status || '';

  console.error('ElevenLabs API error:', status, data);

  if (status === 401 && (providerStatus === 'missing_permissions' || String(providerMessage).toLowerCase().includes('permission'))) {
    return 'The API key is valid, but it is missing a permission. Enable Text to Speech for audio generation and User: Read for the connection/quota check.';
  }
  if (status === 401) {
    return 'ElevenLabs rejected the API key. Check that the key is correct and active.';
  }
  if (status === 402) {
    return 'ElevenLabs has no available API credits for this request. Check your API usage and billing.';
  }
  if (status === 403) {
    return 'Your ElevenLabs plan or API key does not allow this feature. Check Text to Speech permission and API access.';
  }
  if (status === 422) {
    return `ElevenLabs rejected the request. Check the voice ID or model. ${providerMessage}`.trim();
  }
  if (status === 429) {
    return 'The ElevenLabs usage limit was reached. Wait or check your API quota.';
  }

  return `ElevenLabs request failed (${status})${providerStatus ? `: ${providerStatus}` : ''}. ${providerMessage}`.trim();
}

// Check whether the API key works and show the current API subscription quota.
app.get('/api/ai/elevenlabs-status', async (req, res) => {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: 'ELEVENLABS_API_KEY is missing in server/.env.' });
  }

  try {
    const response = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
      headers: { 'xi-api-key': apiKey },
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ message: getElevenLabsError(response.status, data) });
    }

    return res.json({
      tier: data.tier,
      status: data.status,
      used: data.character_count,
      limit: data.character_limit,
      remaining: Math.max(0, data.character_limit - data.character_count),
    });
  } catch (error) {
    console.error('ElevenLabs status check failed:', error.message);
    return res.status(502).json({ message: 'Could not connect to ElevenLabs. Check your internet connection and try again.' });
  }
});

// Turn text (or an image description) into speech.
app.post('/api/ai/read-aloud', async (req, res) => {
  try {
    const { text = '', image = null } = req.body || {};
    let textToRead = String(text).trim();

    if (!textToRead && !image) {
      return res.status(400).json({ message: 'Enter text or upload an image.' });
    }

    // If an image was uploaded, ask Hugging Face to describe it first.
    if (image) {
      if (!process.env.HF_TOKEN) {
        return res.status(503).json({ message: 'HF_TOKEN is missing in server/.env.' });
      }

      const imageResponse = await fetch('https://router.huggingface.co/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'Qwen/Qwen2.5-VL-3B-Instruct',
          messages: [{
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Describe this image briefly for a blind or low-vision user. If it contains readable text, accurately transcribe the important text. Return plain text suitable for text-to-speech.',
              },
              { type: 'image_url', image_url: { url: image } },
            ],
          }],
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(60000),
      });

      const imageData = await imageResponse.json();
      if (!imageResponse.ok) {
        console.error('Hugging Face API error:', imageData);
        return res.status(502).json({
          message: imageData.error || 'Image analysis failed. Check your Hugging Face token.',
        });
      }

      const description = imageData.choices?.[0]?.message?.content;
      if (!description) {
        return res.status(502).json({ message: 'The image model returned an empty result.' });
      }

      textToRead = [textToRead, description.trim()].filter(Boolean).join('\n\n');
    }

    if (!process.env.ELEVENLABS_API_KEY) {
      return res.status(503).json({ message: 'ELEVENLABS_API_KEY is missing in server/.env.' });
    }
    if (textToRead.length > 5000) {
      return res.status(400).json({ message: 'Please keep the text under 5,000 characters.' });
    }

    const voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
    const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_flash_v2_5';

    const speechResponse = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: textToRead,
        model_id: modelId,
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
      signal: AbortSignal.timeout(60000),
    });

    if (!speechResponse.ok) {
      const errorData = await speechResponse.json().catch(() => ({}));
      return res.status(speechResponse.status).json({
        message: getElevenLabsError(speechResponse.status, errorData),
      });
    }

    const audio = Buffer.from(await speechResponse.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(audio);
  } catch (error) {
    console.error('Read-aloud request failed:', error.message);
    return res.status(502).json({ message: 'Could not process the text or image. Please try again.' });
  }
});

// Convert a microphone recording into text.
app.post(
  '/api/ai/transcribe',
  express.raw({
    type: ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'],
    limit: '12mb',
  }),
  async (req, res) => {
    try {
      if (!process.env.ELEVENLABS_API_KEY) {
        return res.status(503).json({ message: 'ELEVENLABS_API_KEY is missing in server/.env.' });
      }
      if (!Buffer.isBuffer(req.body) || !req.body.length) {
        return res.status(400).json({ message: 'Please record audio first.' });
      }

      const mimeType = req.headers['content-type'] || 'audio/webm';
      const extension = mimeType.includes('ogg') ? 'ogg'
        : mimeType.includes('mp4') ? 'mp4'
          : mimeType.includes('mpeg') ? 'mp3' : 'webm';

      const form = new FormData();
      form.append('file', new Blob([req.body], { type: mimeType }), `recording.${extension}`);
      form.append('model_id', 'scribe_v1');

      const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
        method: 'POST',
        headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
        body: form,
        signal: AbortSignal.timeout(60000),
      });

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({
          message: getElevenLabsError(response.status, data),
        });
      }

      return res.json({ text: data.text || '' });
    } catch (error) {
      console.error('Speech-to-text request failed:', error.message);
      return res.status(502).json({ message: 'Could not transcribe this recording. Please try again.' });
    }
  },
);

// Return a clear error for malformed JSON request bodies.
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }
  next(error);
});

app.listen(PORT, () => {
  console.log(`Beyond Sight API is running at http://localhost:${PORT}`);
});
