@echo off
echo Rebuilding AI Video Script Generator...
echo ========================================

REM Stop and remove existing containers
echo Stopping existing containers...
docker-compose down

REM Remove old images to force rebuild
echo Removing old images...
docker rmi video_script_creation-backend 2>nul
docker rmi video_script_creation-frontend 2>nul

REM Build fresh images
echo Building new images...
docker-compose build --no-cache

REM Start services
echo Starting services...
docker-compose up -d

echo ========================================
echo Rebuild complete! Checking services...
timeout /t 10 /nobreak >nul

REM Check health
curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel% == 0 (
    echo Backend is running at http://localhost:5000
) else (
    echo WARNING: Backend not responding yet. Check logs with: docker-compose logs backend
)

echo ========================================
echo Application available at: http://localhost
echo View logs: docker-compose logs -f
pause