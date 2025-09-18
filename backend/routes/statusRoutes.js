const express = require('express');
const logger = require('../utils/logger');

const router = express.Router();

router.get('/job/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    if (!req.app.locals.redisClient) {
      return res.status(503).json({
        success: false,
        error: 'Status service unavailable'
      });
    }

    const jobData = await req.app.locals.redisClient.get(`job:${jobId}`);

    if (!jobData) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    const job = JSON.parse(jobData);

    const response = {
      success: true,
      jobId,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt
    };

    if (job.status === 'completed' && job.videoUrl) {
      response.videoUrl = job.videoUrl;
      response.completedAt = job.completedAt;
      response.downloadUrl = `${process.env.BACKEND_URL}/api/status/download/${jobId}`;
    } else if (job.status === 'failed' && job.error) {
      response.error = job.error;
      response.failedAt = job.failedAt;
    } else if (job.status === 'processing' && job.progress) {
      response.progress = job.progress;
      response.estimatedTimeRemaining = calculateEstimatedTime(job);
    }

    res.json(response);

  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check job status',
      message: error.message
    });
  }
});

router.get('/job/:jobId/poll', async (req, res) => {
  try {
    const { jobId } = req.params;
    const maxWaitTime = 30000;
    const pollInterval = 2000;
    const startTime = Date.now();

    const checkStatus = async () => {
      if (!req.app.locals.redisClient) {
        return { error: 'Service unavailable' };
      }

      const jobData = await req.app.locals.redisClient.get(`job:${jobId}`);

      if (!jobData) {
        return { error: 'Job not found' };
      }

      const job = JSON.parse(jobData);

      if (job.status === 'completed' || job.status === 'failed') {
        return job;
      }

      if (Date.now() - startTime >= maxWaitTime) {
        return { timeout: true, currentStatus: job.status };
      }

      return null;
    };

    const poll = async () => {
      const result = await checkStatus();

      if (result) {
        if (result.error) {
          return res.status(result.error === 'Job not found' ? 404 : 503).json({
            success: false,
            error: result.error
          });
        }

        if (result.timeout) {
          return res.json({
            success: true,
            jobId,
            status: result.currentStatus,
            message: 'Still processing, please continue polling'
          });
        }

        return res.json({
          success: true,
          jobId,
          status: result.status,
          ...(result.status === 'completed' && {
            videoUrl: result.videoUrl,
            completedAt: result.completedAt,
            downloadUrl: `${process.env.BACKEND_URL}/api/status/download/${jobId}`
          }),
          ...(result.status === 'failed' && {
            error: result.error,
            failedAt: result.failedAt
          })
        });
      }

      setTimeout(poll, pollInterval);
    };

    poll();

  } catch (error) {
    logger.error('Polling error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to poll job status',
      message: error.message
    });
  }
});

router.get('/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    if (!req.app.locals.redisClient) {
      return res.status(503).json({
        success: false,
        error: 'Download service unavailable'
      });
    }

    const jobData = await req.app.locals.redisClient.get(`job:${jobId}`);

    if (!jobData) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    const job = JSON.parse(jobData);

    if (job.status !== 'completed' || !job.videoUrl) {
      return res.status(400).json({
        success: false,
        error: 'Video not ready for download',
        status: job.status
      });
    }

    res.json({
      success: true,
      videoUrl: job.videoUrl,
      fileName: `video-${jobId}.mp4`,
      mimeType: 'video/mp4'
    });

  } catch (error) {
    logger.error('Download error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get download link',
      message: error.message
    });
  }
});

router.get('/jobs', async (req, res) => {
  try {
    const { limit = 10, offset = 0, status } = req.query;

    if (!req.app.locals.redisClient) {
      return res.status(503).json({
        success: false,
        error: 'Service unavailable'
      });
    }

    const keys = await req.app.locals.redisClient.keys('job:*');
    const jobs = [];

    for (const key of keys.slice(offset, offset + limit)) {
      const jobData = await req.app.locals.redisClient.get(key);
      if (jobData) {
        const job = JSON.parse(jobData);
        if (!status || job.status === status) {
          jobs.push({
            jobId: key.replace('job:', ''),
            status: job.status,
            createdAt: job.createdAt,
            updatedAt: job.updatedAt
          });
        }
      }
    }

    res.json({
      success: true,
      jobs,
      total: keys.length,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    logger.error('Jobs listing error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list jobs',
      message: error.message
    });
  }
});

function calculateEstimatedTime(job) {
  if (!job.createdAt || !job.progress) {
    return 'Calculating...';
  }

  const elapsed = Date.now() - new Date(job.createdAt).getTime();
  const progressPercent = parseFloat(job.progress) || 0;

  if (progressPercent === 0) {
    return '10-40 minutes';
  }

  const estimatedTotal = elapsed / (progressPercent / 100);
  const remaining = estimatedTotal - elapsed;

  const minutes = Math.ceil(remaining / 60000);

  if (minutes <= 0) {
    return 'Almost complete';
  } else if (minutes === 1) {
    return '1 minute';
  } else {
    return `${minutes} minutes`;
  }
}

module.exports = router;