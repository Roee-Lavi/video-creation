import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button,
  CircularProgress, LinearProgress, Alert, Chip, IconButton
} from '@mui/material';
import {
  Download, Refresh, PlayArrow, Home,
  CheckCircle, Error as ErrorIcon, HourglassEmpty
} from '@mui/icons-material';
import ReactPlayer from 'react-player';
import { motion } from 'framer-motion';
import api from '../services/api';

function VideoPlayer({ jobData, onStartOver }) {
  const [status, setStatus] = useState(jobData?.status || 'processing');
  const [videoUrl, setVideoUrl] = useState(jobData?.videoUrl || null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [estimatedTime, setEstimatedTime] = useState('10-40 minutes');

  useEffect(() => {
    if (!jobData?.jobId || status === 'completed' || status === 'failed') return;

    const pollInterval = setInterval(async () => {
      try {
        const response = await api.getJobStatus(jobData.jobId);
        const data = response.data;

        setStatus(data.status);

        if (data.status === 'completed') {
          setVideoUrl(data.videoUrl);
          clearInterval(pollInterval);
        } else if (data.status === 'failed') {
          setError(data.error || 'Video generation failed');
          clearInterval(pollInterval);
        } else if (data.progress) {
          setProgress(parseFloat(data.progress) || 0);
          setEstimatedTime(data.estimatedTimeRemaining || 'Calculating...');
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [jobData, status]);

  const handleDownload = async () => {
    if (!videoUrl) return;

    try {
      const response = await api.getDownloadLink(jobData.jobId);
      const link = document.createElement('a');
      link.href = response.data.videoUrl;
      link.download = response.data.fileName || 'video.mp4';
      link.click();
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  const handleRetry = async () => {
    try {
      setStatus('processing');
      setError(null);
      setProgress(0);

      const response = await api.retryVideoGeneration(jobData.jobId);
      setStatus(response.data.status);
    } catch (error) {
      setError('Failed to retry video generation');
      console.error('Retry error:', error);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle sx={{ fontSize: 48, color: 'success.main' }} />;
      case 'failed':
        return <ErrorIcon sx={{ fontSize: 48, color: 'error.main' }} />;
      case 'processing':
      default:
        return <HourglassEmpty sx={{ fontSize: 48, color: 'primary.main' }} />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed': return 'success';
      case 'failed': return 'error';
      default: return 'primary';
    }
  };

  return (
    <Box>
      <Card elevation={0}>
        <CardContent sx={{ p: 4 }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              {getStatusIcon()}
              <Typography variant="h4" sx={{ mt: 2, mb: 1 }}>
                {status === 'completed' && 'Your Video is Ready!'}
                {status === 'processing' && 'Creating Your Video...'}
                {status === 'failed' && 'Video Generation Failed'}
              </Typography>
              <Chip
                label={status.toUpperCase()}
                color={getStatusColor()}
                sx={{ mb: 2 }}
              />
            </Box>
          </motion.div>

          {status === 'processing' && (
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Progress
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {progress > 0 ? `${Math.round(progress)}%` : 'Initializing...'}
                </Typography>
              </Box>
              <LinearProgress
                variant={progress > 0 ? 'determinate' : 'indeterminate'}
                value={progress}
                sx={{ height: 8, borderRadius: 4 }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                Estimated time remaining: {estimatedTime}
              </Typography>

              <Alert severity="info" sx={{ mt: 3 }}>
                Your video is being generated. This typically takes 10-40 minutes depending on server load.
                You can safely leave this page and return later - your job ID is: <strong>{jobData?.jobId}</strong>
              </Alert>
            </Box>
          )}

          {status === 'completed' && videoUrl && (
            <Box>
              <Box
                sx={{
                  position: 'relative',
                  paddingTop: '56.25%',
                  borderRadius: 2,
                  overflow: 'hidden',
                  bgcolor: 'black',
                  mb: 3
                }}
              >
                <ReactPlayer
                  url={videoUrl}
                  controls
                  width="100%"
                  height="100%"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<Download />}
                  onClick={handleDownload}
                  sx={{ px: 4 }}
                >
                  Download Video
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<Home />}
                  onClick={onStartOver}
                >
                  Create Another Video
                </Button>
              </Box>

              <Alert severity="success" sx={{ mt: 3 }}>
                Your video has been successfully generated! You can now download it or share it directly.
              </Alert>
            </Box>
          )}

          {status === 'failed' && (
            <Box>
              <Alert severity="error" sx={{ mb: 3 }}>
                {error || 'An unexpected error occurred during video generation.'}
              </Alert>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  startIcon={<Refresh />}
                  onClick={handleRetry}
                >
                  Retry Generation
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Home />}
                  onClick={onStartOver}
                >
                  Start Over
                </Button>
              </Box>
            </Box>
          )}

          {jobData?.jobId && (
            <Box sx={{ mt: 4, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Job ID: {jobData.jobId}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

export default VideoPlayer;