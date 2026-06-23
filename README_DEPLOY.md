Deployment quickstart

This repository contains a Nest backend and a Next.js frontend. To build and run both services locally using Docker:

1. Make sure you have Docker installed.

2. Copy the provided example env files and fill in your real values:

   - `backend/.env.example` → `backend/.env`
   - `frontend/.env.example` → `frontend/.env`

   Required backend secrets:
   - `GROQ_API_KEY` (if using Groq)
   - `HUGGINGFACEHUB_API_TOKEN` (for embeddings)
   - `DATABASE_URL` (Postgres or other for Prisma)

3. Build and start with Docker Compose:

```bash
docker-compose build --pull
docker-compose up -d
```

4. Access the app:

- Frontend: http://localhost:3000
- Backend API: http://localhost:3006

Notes
- The Dockerfiles produce production images. Provide secret env vars via an env file or your deployment platform.
- If you deploy to a cloud provider, adapt the Dockerfiles or use your provider's build system.
