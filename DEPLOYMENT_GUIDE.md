# Deployment Guide - AI Video Script Generator

## Quick Deployment

### Step 1: Prerequisites Check
Ensure you have:
- Docker Desktop installed and running
- Azure OpenAI API access with deployment configured
- n8n webhook endpoint ready
- At least 4GB RAM available
- Port 80 and 5000 available

### Step 2: Environment Setup

1. **Copy and configure environment file:**
```bash
cp .env.example .env
```

2. **Edit `.env` with your credentials:**
```env
# REQUIRED - Azure OpenAI
AZURE_OPENAI_API_KEY=your_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4-turbo

# REQUIRED - Webhook
WEBHOOK_URL=https://your-n8n.com/webhook/xxx
WEBHOOK_API_KEY=your_webhook_key

# OPTIONAL - Customize if needed
PORT=5000
REDIS_URL=redis://redis:6379
```

### Step 3: Launch Application

**Windows:**
```cmd
start.bat
```

**Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

**Manual Docker:**
```bash
docker-compose up -d
```

### Step 4: Verify Deployment

1. Check health endpoint: http://localhost:5000/health
2. Access application: http://localhost
3. View logs: `docker-compose logs -f`

## Production Deployment

### 1. Security Hardening

**Update `.env` for production:**
```env
NODE_ENV=production
JWT_SECRET=[generate-64-char-random-string]
SESSION_SECRET=[generate-64-char-random-string]
CORS_ORIGIN=https://your-domain.com
```

**Generate secure secrets:**
```bash
openssl rand -base64 48
```

### 2. SSL/TLS Configuration

Add SSL to nginx.conf:
```nginx
server {
    listen 443 ssl http2;
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    # ... rest of config
}
```

### 3. Domain Configuration

Update environment:
```env
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com
STATIC_URL=https://static.yourdomain.com
```

### 4. Performance Optimization

**Enable caching:**
```yaml
# docker-compose.yml
redis:
  command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
```

**Configure rate limiting:**
```env
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX_REQUESTS=50
```

### 5. Monitoring Setup

**Add health checks:**
```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
  interval: 30s
  timeout: 10s
  retries: 3
```

**Enable logging:**
```env
LOG_LEVEL=info
LOG_FILE=/var/log/app.log
```

## Cloud Deployment

### AWS ECS/Fargate

1. **Push images to ECR:**
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin [account].dkr.ecr.us-east-1.amazonaws.com
docker tag video-script-backend:latest [account].dkr.ecr.us-east-1.amazonaws.com/video-script-backend:latest
docker push [account].dkr.ecr.us-east-1.amazonaws.com/video-script-backend:latest
```

2. **Create task definition** with environment variables from AWS Secrets Manager

3. **Configure ALB** for load balancing

### Azure Container Instances

1. **Push to Azure Container Registry:**
```bash
az acr login --name yourregistry
docker tag video-script-backend yourregistry.azurecr.io/video-script-backend
docker push yourregistry.azurecr.io/video-script-backend
```

2. **Deploy with Azure CLI:**
```bash
az container create --resource-group myResourceGroup --file docker-compose.yml
```

### Google Cloud Run

1. **Build and push:**
```bash
gcloud builds submit --tag gcr.io/PROJECT-ID/video-script-backend
```

2. **Deploy:**
```bash
gcloud run deploy --image gcr.io/PROJECT-ID/video-script-backend --platform managed
```

## Scaling Considerations

### Horizontal Scaling

```yaml
# docker-compose.prod.yml
backend:
  deploy:
    replicas: 3
    resources:
      limits:
        cpus: '2'
        memory: 2G
```

### Database Scaling

For high load, consider:
- Redis Cluster for session management
- PostgreSQL for persistent data
- S3/Azure Blob for file storage

### CDN Configuration

Serve static assets via CDN:
```env
STATIC_URL=https://cdn.yourdomain.com
```

## Backup Strategy

### Data Backup

```bash
# Backup Redis
docker exec redis redis-cli SAVE
docker cp redis:/data/dump.rdb ./backups/

# Backup uploads
tar -czf uploads-backup.tar.gz uploads/
```

### Automated Backups

Create cron job:
```cron
0 2 * * * /opt/scripts/backup.sh
```

## Troubleshooting

### Common Issues

1. **Port conflicts:**
```bash
netstat -tulpn | grep -E ':(80|5000|6379)'
```

2. **Memory issues:**
```bash
docker system prune -a
docker volume prune
```

3. **Permission errors:**
```bash
chmod -R 755 uploads/
chown -R 1001:1001 backend/logs/
```

### Debug Mode

Enable debug logging:
```env
LOG_LEVEL=debug
NODE_ENV=development
```

### Performance Monitoring

```bash
# Check resource usage
docker stats

# Monitor logs
docker-compose logs -f backend

# Check Redis
docker exec redis redis-cli INFO
```

## Maintenance

### Regular Updates

```bash
# Update dependencies
cd backend && npm update
cd ../frontend && npm update

# Rebuild images
docker-compose build --no-cache

# Restart services
docker-compose restart
```

### Health Monitoring

Set up monitoring endpoints:
- `/health` - Overall health
- `/api/status/jobs` - Job queue status
- `/metrics` - Performance metrics

## Support & Resources

- Documentation: `/README.md`
- API Reference: `http://localhost:5000/api-docs`
- Logs: `docker-compose logs [service]`
- Issues: Check GitHub Issues

## Emergency Procedures

### Service Recovery

```bash
# Full restart
docker-compose down
docker-compose up -d

# Clear Redis cache
docker exec redis redis-cli FLUSHALL

# Reset to clean state
docker-compose down -v
docker-compose up -d
```

### Rollback Procedure

```bash
# Tag current version
docker tag app:latest app:backup

# Rollback if needed
docker tag app:backup app:latest
docker-compose up -d
```

## Contact

For production support, contact your DevOps team or system administrator.