# Docker Setup & Deployment Guide

## Local Development

1. **Set up environment variables:**
   ```bash
   # Edit with real secrets
   nano backend/.env
   nano frontend/.env
   ```

2. **Start services in development mode:**
   ```bash
   docker compose up --pull always
   ```
   The `docker-compose.override.yml` enables hot reload:
   - Backend: `npm run start:dev` (file watching)
   - Frontend: `npm run dev` (Next.js dev server)

3. **View logs:**
   ```bash
   docker compose logs -f backend
   docker compose logs -f frontend
   ```

4. **Stop services:**
   ```bash
   docker compose down
   ```

---

## Production Deployment

### Using Docker Compose (Single Host)

1. **Build images:**
   ```bash
   docker compose build --pull
   ```

2. **Start services:**
   ```bash
   docker compose -f docker-compose.yml up -d
   ```
   Note: Omit `docker-compose.override.yml` for production.

3. **Health checks:**
   ```bash
   docker compose ps
   docker compose logs backend
   docker compose logs frontend
   ```

### Using Docker Hub Registry

1. **Build and tag for registry:**
   ```bash
   docker build -t <your-username>/kb-chatbot-backend:latest ./backend
   docker build -t <your-username>/kb-chatbot-frontend:latest ./frontend
   ```

2. **Push to Docker Hub:**
   ```bash
   docker login
   docker push <your-username>/kb-chatbot-backend:latest
   docker push <your-username>/kb-chatbot-frontend:latest
   ```

3. **Update docker-compose.yml to use registry images:**
   ```yaml
   services:
     backend:
       image: <your-username>/kb-chatbot-backend:latest
       build: ./backend  # Remove if using pre-built images
     frontend:
       image: <your-username>/kb-chatbot-frontend:latest
       build: ./frontend
   ```

### CI/CD with GitHub Actions

1. **Set GitHub Secrets:**
   - `DOCKER_USERNAME`: Your Docker Hub username
   - `DOCKER_PASSWORD`: Your Docker Hub access token

2. **Push to main/develop:**
   ```bash
   git push origin main
   ```
   GitHub Actions automatically:
   - Builds both images
   - Tags with branch/version
   - Pushes to Docker Hub
   - Caches layers for faster builds

3. **Pull images on deployment server:**
   ```bash
   docker compose pull
   docker compose up -d
   ```

---

## Environment Variables

### Backend (.env)

Required:
- `DATABASE_URL`: PostgreSQL connection string
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`: Supabase config
- `GROQ_API_KEY`: Groq LLM API key
- `HUGGINGFACEHUB_API_TOKEN`: HuggingFace token
- `CLERK_SECRET_KEY`: Clerk auth secret

Optional:
- `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`: AWS S3 for document storage
- `REDIS_URL`: Redis for BullMQ job queue

### Frontend (.env)

Required:
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk public key
- `CLERK_SECRET_KEY`: Clerk secret
- `NEXT_PUBLIC_BACKEND_URL`: Backend service URL

---

## Monitoring & Scaling

### Container Health

```bash
# Check container status
docker compose ps

# View resource usage
docker stats kb-chatbot-backend kb-chatbot-frontend

# Check logs for errors
docker compose logs --tail=50 backend
```

### Scaling (Kubernetes/Swarm)

For multi-node deployment, use Kubernetes or Docker Swarm instead of Compose. The Dockerfiles support standard orchestration patterns:
- Health checks defined
- Non-root user for security
- Multi-stage builds for minimal images

### Network

- Services communicate via `app-network` bridge
- Frontend accesses backend at `http://backend:3006`
- Expose only ports 3000 (frontend) and 3006 (backend) to the host

---

## Troubleshooting

### Backend won't start

```bash
docker compose logs backend
# Check DATABASE_URL, SUPABASE keys, GROQ_API_KEY
```

### Frontend can't reach backend

```bash
docker compose exec frontend curl http://backend:3006/health
# If fails, check NEXT_PUBLIC_BACKEND_URL in frontend .env
```

### Out of memory

```bash
docker stats --no-stream
# Increase Docker Desktop memory or add memory limits to compose
```

### Clear everything

```bash
docker compose down -v
docker system prune -a
```
