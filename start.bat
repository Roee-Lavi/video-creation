@echo off
echo ========================================
echo AI Video Script Generator - Starting Application
echo ========================================

REM Check if .env file exists
if not exist .env (
    echo WARNING: .env file not found!
    echo Creating .env from .env.example...
    copy .env.example .env
    echo .env file created. Please update it with your actual API keys.
    echo.
    echo Required configurations:
    echo - Azure OpenAI API credentials
    echo - n8n webhook URL
    echo.
    pause
)

REM Create necessary directories
echo Creating necessary directories...
if not exist uploads mkdir uploads
if not exist backend\logs mkdir backend\logs
if not exist backend\static mkdir backend\static
if not exist frontend\build mkdir frontend\build

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ERROR: Docker is not running. Please start Docker Desktop and try again.
    pause
    exit /b 1
)

REM Stop any running containers
echo Stopping any existing containers...
docker-compose down

REM Build and start the application
echo Building Docker images...
docker-compose build

echo Starting services...
docker-compose up -d

REM Wait for services to be ready
echo Waiting for services to be ready...
timeout /t 10 /nobreak >nul

REM Check health status
echo Checking service health...

curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel% == 0 (
    echo Backend is running at http://localhost:5000
) else (
    echo WARNING: Backend health check failed
)

curl -s http://localhost >nul 2>&1
if %errorlevel% == 0 (
    echo Frontend is running at http://localhost
) else (
    echo WARNING: Frontend health check failed
)

echo.
echo ========================================
echo Application is ready!
echo.
echo Access the application at: http://localhost
echo API Documentation: http://localhost:5000/api
echo View logs: docker-compose logs -f
echo Stop application: docker-compose down
echo.
echo ========================================
pause