# AI Video Script Generator

A comprehensive web application that generates AI-powered 7-scene video scripts and triggers video generation through n8n webhook integration.

## Features

- **Multi-Step Form Interface**: Intuitive 6-step form collecting brand, character, message, and style preferences
- **AI-Powered Script Generation**: Uses Azure OpenAI to create compelling 7-scene scripts (8 seconds per scene)
- **Script Preview & Editing**: Review and modify generated scripts before video creation
- **Video Generation Integration**: Seamless webhook integration with n8n workflow
- **Real-time Status Updates**: Long-polling system for tracking 10-40 minute video generation
- **Image Upload Support**: Character and product image uploads with static serving
- **Professional UI**: Modern, responsive design with Material-UI components

## Architecture

```
Frontend (React) → Backend (Express) → Azure OpenAI
                                     ↓
                                  n8n Webhook → Video Generation
```

## Prerequisites

- Docker and Docker Compose
- Azure OpenAI API access
- n8n instance with video generation workflow
- Node.js 18+ (for local development)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd video_script_creation
```

### 2. Configure Environment Variables

Copy the example environment file and update with your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=your_actual_api_key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=your_deployment_name

# Webhook Configuration
WEBHOOK_URL=https://your-n8n-instance.com/webhook/your-webhook-id
WEBHOOK_API_KEY=your_webhook_api_key
```

### 3. Run with Docker Compose

```bash
docker-compose up -d
```

The application will be available at:
- Frontend: http://localhost
- Backend API: http://localhost:5000/api
- Health Check: http://localhost:5000/health

### 4. Optional: Run with Redis (Recommended for Production)

Add Redis service to docker-compose.yml:

```yaml
redis:
  image: redis:alpine
  ports:
    - "6379:6379"
  networks:
    - app-network
```

## Development Setup

### Backend Development

```bash
cd backend
npm install
npm run dev
```

### Frontend Development

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

### Script Generation
- `POST /api/scripts/generate` - Generate new script
- `GET /api/scripts/:scriptId` - Retrieve script
- `PUT /api/scripts/:scriptId/edit` - Edit script scenes
- `POST /api/scripts/regenerate/:scriptId` - Regenerate specific scenes

### File Upload
- `POST /api/upload/image` - Upload character image
- `POST /api/upload/logo` - Upload product logo
- `POST /api/upload/brand-guidelines` - Upload brand guidelines

### Video Generation
- `POST /api/webhook/trigger` - Trigger video generation
- `POST /api/webhook/callback/:jobId` - Webhook callback endpoint
- `POST /api/webhook/retry/:jobId` - Retry failed generation

### Status Monitoring
- `GET /api/status/job/:jobId` - Check job status
- `GET /api/status/job/:jobId/poll` - Long-poll for status updates
- `GET /api/status/download/:jobId` - Get download link

## Webhook Integration

The application sends the following JSON structure to your n8n webhook:

```json
{
  "jobId": "unique-job-id",
  "scriptId": "script-id",
  "scenes": [
    {
      "scene_number": 1,
      "script": "Scene content",
      "duration": 8
    }
    // ... 7 scenes total
  ],
  "character": {
    "use_uploaded_image": true,
    "image_url": "https://...",
    "description": "Character description"
  },
  "metadata": {
    "brand": "Company Name",
    "goal": "sales",
    "target_audience": "young professionals",
    "emotions": ["inspiring", "professional"],
    "style": "cinematic",
    "language": "en"
  }
}
```

## Form Structure

1. **General Context**: Brand, goal, target audience
2. **Character & Visual**: Character image/description, role
3. **Message & Storyline**: Main message, emotions, script approach
4. **Product Details**: Product description, scene appearance
5. **Style & Branding**: Brand colors, fonts, video style
6. **Review & Submit**: Final review before generation

## Advanced Prompt Engineering

The application uses sophisticated two-stage prompt processing:

1. **Decision Stage**: Resolves "let AI decide" fields using context
2. **Script Generation**: Creates compelling 7-scene narratives with:
   - Scene-specific visual descriptions
   - Dialogue and text overlays
   - Emotional progression
   - Clear call-to-action

## File Storage

Uploaded images are stored in:
- Static volume: `/app/static` (publicly accessible)
- Uploads volume: `/app/uploads` (private files)

## Security Features

- Rate limiting on API endpoints
- File type and size validation
- CORS configuration
- Helmet.js security headers
- Input sanitization

## Monitoring

- Health endpoint: `/health`
- Structured logging with Winston
- Redis-based job tracking
- Error recovery mechanisms

## Troubleshooting

### Common Issues

1. **Webhook Timeout**: Increase `WEBHOOK_TIMEOUT` in .env
2. **File Upload Errors**: Check `MAX_FILE_SIZE` and file permissions
3. **Redis Connection**: Ensure Redis is running if configured
4. **CORS Issues**: Verify `CORS_ORIGIN` matches frontend URL

### Logs

Check application logs:
```bash
docker-compose logs backend
docker-compose logs frontend
```

## Production Deployment

1. Use production-ready secrets in `.env`
2. Enable Redis for session management
3. Configure proper domain names
4. Set up SSL/TLS certificates
5. Implement monitoring and alerting
6. Configure backup strategies

## Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## License

[Your License Here]

## Support

For issues and questions, please create an issue in the repository.