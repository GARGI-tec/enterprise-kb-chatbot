# Enterprise KB Chatbot - Complete Deployment Guide

## Project Summary
✅ **Fully containerized NestJS + Next.js application** with Supabase, Redis, Groq LLM, and document ingestion.

## Architecture
- **Frontend**: Next.js 16.2 (Next.js App Router, Clerk auth, Tailwind CSS) → Port 3000
- **Backend**: NestJS API (LangChain, Prisma, pdf/docx processing) → Port 3006
- **Database**: Supabase PostgreSQL with pgvector (hosted, not in Docker)
- **Cache**: Redis 7-Alpine for BullMQ job queue
- **Storage**: AWS S3 for document files
- **Auth**: Clerk for user authentication

## Quick Start (Local Development)

### Prerequisites
- Docker & Docker Compose
- Node.js 20+
- Accounts: Supabase, Clerk, Groq API, HuggingFace, AWS S3

### 1. Clone & Setup
```bash
git clone <your-repo>
cd enterprise-kb-chatbot
```

### 2. Configure Environment Variables
```bash
# Backend secrets
cp backend/.env.example backend/.env
# Edit backend/.env with:
# - SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
# - GROQ_API_KEY
# - HUGGINGFACEHUB_API_TOKEN
# - S3_BUCKET, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY
# - CLERK_SECRET_KEY
# - REDIS_URL (external Upstash or local)

# Frontend secrets
cp frontend/.env.example frontend/.env
# Edit frontend/.env with:
# - NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
# - CLERK_SECRET_KEY
# - NEXT_PUBLIC_BACKEND_URL=http://localhost:3006
```

### 3. Start All Services
```bash
docker compose up -d
```

### 4. Verify
```bash
# Check all services are healthy
docker compose ps

# Backend health check
curl http://localhost:3006/health

# Frontend
open http://localhost:3000
```

---

## CI/CD with GitHub Actions

### 1. Set GitHub Secrets
In your GitHub repo, go to **Settings > Secrets and variables > Actions** and add:

```
DOCKER_USERNAME     → your Docker Hub username
DOCKER_PASSWORD     → your Docker Hub access token (not password)
```

### 2. Workflow Triggers
The `.github/workflows/docker-build-push.yml` automatically:
- **Builds** both backend and frontend images on push to `main` or `develop`
- **Tags** images with branch name and git SHA
- **Pushes** to Docker Hub (requires DOCKER_USERNAME/DOCKER_PASSWORD)
- **Caches** layers for faster rebuilds

### 3. Push to Trigger CI/CD
```bash
git add .
git commit -m "Deploy to production"
git push origin main  # Triggers GitHub Actions
```

GitHub Actions will:
1. Build backend → `<docker-user>/kb-chatbot-backend:main`
2. Build frontend → `<docker-user>/kb-chatbot-frontend:main`
3. Push to Docker Hub

### 4. Monitor Builds
Go to **Actions** tab in GitHub to see build logs and status.

---

## Production Deployment (Single Server)

### 1. On Your Server (Linux/Ubuntu)
```bash
# Install Docker
sudo apt-get update
sudo apt-get install docker.io docker-compose -y
sudo usermod -aG docker $USER

# Clone your repo
git clone <your-repo>
cd enterprise-kb-chatbot
```

### 2. Pull Pre-built Images from Docker Hub
```bash
# Create production-only compose file (no build step)
cat > docker-compose.prod.yml <<EOF
services:
  redis:
    image: redis:7-alpine
    container_name: kb-chatbot-redis
    ports:
      - "6379:6379"
    restart: unless-stopped

  backend:
    image: <your-docker-user>/kb-chatbot-backend:main
    container_name: kb-chatbot-backend
    ports:
      - "3006:3006"
    env_file:
      - .env.prod
    depends_on:
      redis:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - app-network

  frontend:
    image: <your-docker-user>/kb-chatbot-frontend:main
    container_name: kb-chatbot-frontend
    ports:
      - "3000:3000"
    env_file:
      - .env.prod
    depends_on:
      backend:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
EOF

# Create production .env
cp backend/.env.example .env.prod
# Edit .env.prod with PRODUCTION secrets
```

### 3. Start Services
```bash
docker login  # Use your Docker Hub credentials
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

### 4. Verify
```bash
docker compose -f docker-compose.prod.yml ps
curl http://localhost:3006/health
curl http://localhost:3000
```

---

## Scaling & Advanced

### Kubernetes Deployment
For multi-node deployments, use Kubernetes:
```bash
# Create deployments from docker-compose
kompose convert -f docker-compose.yml -o k8s/

# Deploy
kubectl apply -f k8s/
kubectl get pods
```

### Nginx Reverse Proxy (Optional)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
    }

    location /api {
        proxy_pass http://localhost:3006;
        proxy_set_header Host $host;
    }
}
```

### SSL/TLS with Let's Encrypt
```bash
sudo apt install certbot nginx-certbot
sudo certbot certonly --nginx -d your-domain.com
```

---

## Troubleshooting

### Backend won't start
```bash
# Check logs
docker logs kb-chatbot-backend

# Verify environment variables
docker exec kb-chatbot-backend env | grep SUPABASE
docker exec kb-chatbot-backend env | grep GROQ

# Restart
docker compose restart backend
```

### Frontend can't reach backend
```bash
# Test connectivity
docker exec kb-chatbot-frontend curl http://backend:3006/health

# Check NEXT_PUBLIC_BACKEND_URL in frontend .env
# For production: use full domain, not localhost
```

### Out of memory
```bash
# Check resource usage
docker stats

# Increase Docker memory (Docker Desktop settings)
# Or add memory limits to docker-compose.yml
```

### Redis connection issues
```bash
# Test Redis
docker exec kb-chatbot-redis redis-cli ping
# Output: PONG
```

---

## File Structure
```
enterprise-kb-chatbot/
├── backend/
│   ├── Dockerfile              # Multi-stage, Node 20
│   ├── .dockerignore
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma       # Supabase PostgreSQL
│   ├── src/
│   │   └── modules/            # NestJS modules
│   └── .env
├── frontend/
│   ├── Dockerfile              # Multi-stage, Node 20
│   ├── .dockerignore
│   ├── package.json
│   ├── src/
│   │   └── app/                # Next.js App Router
│   └── .env
├── docker-compose.yml          # Production (no build)
├── .github/
│   └── workflows/
│       └── docker-build-push.yml  # GitHub Actions CI/CD
├── .env                        # Local dev secrets (git-ignored)
└── DOCKER_SETUP.md            # Setup guide
```

---

## Key Features Deployed
✅ Document ingestion (PDF, DOCX, TXT)  
✅ Vector embeddings (HuggingFace MiniLM)  
✅ LLM summarization (Groq)  
✅ Chat with RAG (LangChain)  
✅ User personalization  
✅ Clerk authentication  
✅ Multi-organization support  
✅ Health checks & auto-restart  
✅ Non-root security  
✅ Layer caching for fast builds  

---

## Support & Next Steps
1. **Test locally** with `docker compose up`
2. **Set GitHub Secrets** for CI/CD automation
3. **Deploy** production image to your server
4. **Monitor** with `docker logs` and `docker stats`
5. **Scale** with Kubernetes if needed

For issues, check logs: `docker compose logs <service-name>`
