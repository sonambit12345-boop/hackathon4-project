
Action: file_editor create /app/postman-lite/README.md --file-text "# Postman Lite

A lightweight, browser-based API testing playground built for a hackathon.
Node.js/Express proxy backend + Vanilla JS/HTML/CSS frontend. **No database.**

## Structure

```
postman-lite/
├── backend/
│   ├── package.json
│   └── server.js       # Express proxy on port 5000
└── frontend/
    ├── index.html      # Dark developer-themed dashboard
    ├── styles.css
    └── app.js          # Request builder + localStorage persistence
```

## Run it

```bash
# 1. Backend
cd backend
npm install
npm start                  # http://localhost:5000

# 2. Frontend (any static server, or just open the file)
cd ../frontend
python3 -m http.server 5173
# then open http://localhost:5173
```

## Feature checklist

- HTTP methods: **GET / POST / PUT / PATCH / DELETE / QUERY** (+ HEAD, OPTIONS)
- Request builder with Params / Headers / Body tabs (JSON, text, form-data)
- Response viewer with **status, response time (ms), response size, syntax-highlighted JSON**
- **Collections** and **Environment Variables** persisted to `localStorage`
- `{VAR_NAME}` substitution in URL, headers, params and body
- 4xx / 5xx responses handled gracefully — proxy never crashes
- Live proxy health indicator in the top bar

## How the proxy works

Browsers cannot freely call arbitrary third-party APIs from the frontend because
of CORS. Postman Lite ships a tiny **Express proxy** at `/api/proxy` that acts
as a trusted middleman:

1. The frontend collects the user's inputs (method, URL, headers, body, params)
   and substitutes `{VAR}` placeholders using the active environment.
2. It POSTs the resulting envelope to `http://localhost:5000/api/proxy`.
3. The proxy forwards the request via **axios**, timing it with
   `Date.now()` before and after the call, and computing the byte size of the
   raw response body.
4. It uses `validateStatus: () => true` so 4xx/5xx don't throw — the real
   status and body are returned verbatim.
5. The frontend renders status, time, size and the pretty-printed, syntax-
   highlighted response.

## Talking points

- **No database rule:** persistence is 100% `localStorage`. State survives
  refreshes; no backend writes.
- **QUERY method:** explicitly listed in the allowed methods array and passed
  through to axios, which forwards the verb literally.
- **Modular code:** backend is a single ~90 LOC file with one endpoint;
  frontend is split into clear sections (state, DOM, KV rows, request build,
  response render, collections, environments).
- **Graceful failures:** network errors and unreachable proxy are caught and
  surfaced in the UI, never crash the server or the page.
"
Observation: Create successful: /app/postman-lite/README.md


# Postman Lite

## Home Page
![Home Page](images/homepage.png)

## Get Method Response
![Get Method Response](images/getMethod.png)

## Post Method Response
![Post Method Response](images/postMethod.png)

## Query Method Response
![Query Method Response](images/QueryMethod.png)

## Delete Method And Response
![Delete Method And Response](images/delete.png)
![Delete Method And Response](images/delete2.png)