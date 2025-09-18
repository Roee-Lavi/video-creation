#!/bin/bash

echo "🚀 AI Video Script Generator - Starting Application"
echo "=================================================="

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo "✅ .env file created. Please update it with your actual API keys."
    echo ""
    echo "Required configurations:"
    echo "- Azure OpenAI API credentials"
    echo "- n8n webhook URL"
    echo ""
    read -p "Press Enter after updating .env file to continue..."
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p uploads backend/logs backend/static frontend/build

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Stop any running containers
echo "🛑 Stopping any existing containers..."
docker-compose down

# Build and start the application
echo "🔨 Building Docker images..."
docker-compose build

echo "🚀 Starting services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check health status
echo "🔍 Checking service health..."

# Check backend health
if curl -s http://localhost:5000/health > /dev/null; then
    echo "✅ Backend is running at http://localhost:5000"
else
    echo "⚠️  Backend health check failed"
fi

# Check frontend
if curl -s http://localhost > /dev/null; then
    echo "✅ Frontend is running at http://localhost"
else
    echo "⚠️  Frontend health check failed"
fi

echo ""
echo "=================================================="
echo "✨ Application is ready!"
echo ""
echo "🌐 Access the application at: http://localhost"
echo "📊 API Documentation: http://localhost:5000/api"
echo "🔍 View logs: docker-compose logs -f"
echo "🛑 Stop application: docker-compose down"
echo ""
echo "=================================================="