# Seating Manager Mock Backend

Lightweight Express mock backend that implements the API endpoints consumed by the Seating Manager UI in the ACADEX frontend.

Run locally:

```bash
cd backend-seating-mock
npm install
npm start
```

Server runs on `http://localhost:4000` by default.

Implemented endpoints (examples):

- `GET /api/seating/summary`
- `GET /api/exams/upcoming`
- `GET /api/students`
- `GET /api/exams`
- `GET /api/rooms`
- `POST /api/rooms` (create room)
- `POST /api/seating/allocate` (body: `{ examId }`)
- `GET /api/payments`
- `POST /api/verify-qr` (body: `{ qrCode }`)
- `GET /api/analytics/overview`
- `GET /api/halltickets/sample` (redirects to sample PDF)

Notes: This uses in-memory sample data and is intended for local UI development and testing only.
