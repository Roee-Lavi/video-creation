@echo off
echo Restarting backend with updated CORS settings...
docker-compose restart backend
timeout /t 5 /nobreak >nul
echo Backend restarted!
echo Checking health...
curl -s http://localhost:5000/health
echo.
echo Backend has been restarted with updated CORS configuration.
echo Try submitting the form again.
pause