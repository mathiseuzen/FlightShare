# FlightShare front-end

Owner: Antoine (design and front-end). Requirements: [srs.md](../srs.md), sections FR and NFR. Planned stack: React, Vite, TypeScript, Leaflet, PWA.

The folder is empty until the front-end is started. Only put front-end code here.

## Talking to the back-end

- The back-end is in [backend/](../backend/). It runs on `http://localhost:3000`.
- The front-end calls the API with paths starting with `/api/`, for example `/api/health`.
- In development, Vite forwards `/api` to the back-end, so no CORS setup is needed. This is set up when the front-end is created.
- Each route the front-end uses must be agreed with the back-end owner first: method, path, request body, response, and error codes.
