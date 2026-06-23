# Enterprise KB Chatbot

This repository contains two separate services:

- `backend/` — NestJS API backend
- `frontend/` — Next.js frontend with Clerk authentication

## Environment setup

This repository uses environment variables for secrets and runtime configuration. Do not commit `.env` files.

Template files are provided for each service:

- `backend/.env.example`
- `frontend/.env.example`

To get started:

1. Copy the example files:
   - `cp backend/.env.example backend/.env`
   - `cp frontend/.env.example frontend/.env`
2. Fill in the real secret values.
3. Run the services from each folder.

## Local development

### Backend

```bash
cd backend
npm install
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Docker Compose

The repository also provides `docker-compose.yml` to run both services together.
If you prefer Docker, build and start with:

```bash
docker-compose build --pull
docker-compose up -d
```

## Notes

- The frontend and backend ignore `.env` files.
- Only `.env.example` templates are safe to commit.
- Use a separate `backend/.env` and `frontend/.env` for local secrets.

For deployment-specific guidance, see `README_DEPLOY.md`.
