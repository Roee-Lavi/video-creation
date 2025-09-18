const express = require('express');
const axios = require('axios');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

router.post('/trigger', async (req, res) => {
  try {
    const { scriptId, scenes, character, metadata } = req.body;

    if (!scenes || scenes.length !== 7) {
      return res.status(400).json({
        success: false,
        error: 'Invalid scenes data'
      });
    }

    const jobId = uuidv4();
    const webhookUrl = process.env.WEBHOOK_URL;
    const webhookApiKey = process.env.WEBHOOK_API_KEY;

    logger.info(`Triggering webhook for job ${jobId}, script ${scriptId}`);

    // Extract character prompts if they exist (from the new structure)
    const characterPrompts = req.body.characterPrompts || [];

    const webhookPayload = {
      jobId,
      scriptId,
      // Character prompts for image generation (sent to image generation model)
      characterPrompts: characterPrompts.length > 0 ? characterPrompts : [
        {
          id: 1,
          name: character?.name || 'Main Character',
          imagePrompt: character?.description || 'Professional presenter in business attire',
          appearsInScenes: [1, 2, 3, 4, 5, 6, 7]
        }
      ],
      // Self-contained scenes for VEO 3 (each with full context)
      scenes: scenes.map((scene, index) => ({
        scene_number: scene.scene_number || index + 1,
        script: scene.script,
        duration: scene.duration || 8,
        // Full scene context for VEO 3
        context: scene.context || `Brand: ${metadata?.brand}, Style: ${metadata?.style}`,
        // Which character(s) appear in this scene
        characters: scene.characters || 'Main Character',
        // Complete self-contained description for VEO 3
        fullDescription: scene.fullDescription || scene.script
      })),
      // Legacy character field for backward compatibility
      character: {
        use_uploaded_image: character?.use_uploaded_image || false,
        image_url: character?.image_url || null,
        description: character?.description || 'Professional presenter'
      },
      metadata: {
        brand: metadata?.brand || '',
        goal: metadata?.goal || 'awareness',
        target_audience: metadata?.targetAudience || '',
        emotions: metadata?.emotions || [],
        style: metadata?.style || 'modern',
        language: metadata?.language || 'en',
        timestamp: new Date().toISOString()
      }
    };

    if (req.app.locals.redisClient) {
      await req.app.locals.redisClient.setEx(
        `job:${jobId}`,
        parseInt(process.env.REDIS_TTL) || 7200,
        JSON.stringify({
          status: 'pending',
          scriptId,
          createdAt: new Date().toISOString(),
          webhookPayload
        })
      );
    }

    const webhookResponse = await axios.post(webhookUrl, webhookPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${webhookApiKey}`,
        'X-Job-ID': jobId
      },
      timeout: parseInt(process.env.WEBHOOK_TIMEOUT) || 2400000,
      validateStatus: (status) => status < 500
    });

    if (webhookResponse.status === 200 || webhookResponse.status === 201) {
      if (req.app.locals.redisClient) {
        await req.app.locals.redisClient.setEx(
          `job:${jobId}`,
          parseInt(process.env.REDIS_TTL) || 7200,
          JSON.stringify({
            status: 'processing',
            scriptId,
            createdAt: new Date().toISOString(),
            webhookResponse: webhookResponse.data
          })
        );
      }

      logger.info(`Webhook triggered successfully for job ${jobId}`);

      res.json({
        success: true,
        jobId,
        status: 'processing',
        message: 'Video generation initiated',
        estimatedTime: '10-40 minutes'
      });
    } else {
      throw new Error(`Webhook returned status ${webhookResponse.status}`);
    }

  } catch (error) {
    logger.error('Webhook trigger error:', error);

    if (error.code === 'ECONNABORTED') {
      return res.status(504).json({
        success: false,
        error: 'Webhook timeout',
        message: 'The video generation service took too long to respond'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to trigger video generation',
      message: error.message
    });
  }
});

router.post('/callback/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, videoUrl, error, progress } = req.body;

    logger.info(`Webhook callback received for job ${jobId}: ${status}`);

    if (req.app.locals.redisClient) {
      const jobData = await req.app.locals.redisClient.get(`job:${jobId}`);

      if (jobData) {
        const job = JSON.parse(jobData);
        job.status = status;
        job.updatedAt = new Date().toISOString();

        if (status === 'completed' && videoUrl) {
          job.videoUrl = videoUrl;
          job.completedAt = new Date().toISOString();
        } else if (status === 'failed' && error) {
          job.error = error;
          job.failedAt = new Date().toISOString();
        } else if (status === 'processing' && progress) {
          job.progress = progress;
        }

        await req.app.locals.redisClient.setEx(
          `job:${jobId}`,
          parseInt(process.env.REDIS_TTL) || 7200,
          JSON.stringify(job)
        );
      }
    }

    res.json({
      success: true,
      message: 'Callback processed'
    });

  } catch (error) {
    logger.error('Webhook callback error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process callback'
    });
  }
});

router.post('/retry/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    if (!req.app.locals.redisClient) {
      return res.status(503).json({
        success: false,
        error: 'Redis not available'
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

    if (job.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Job already completed'
      });
    }

    logger.info(`Retrying webhook for job ${jobId}`);

    const webhookResponse = await axios.post(
      process.env.WEBHOOK_URL,
      job.webhookPayload,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.WEBHOOK_API_KEY}`,
          'X-Job-ID': jobId,
          'X-Retry': 'true'
        },
        timeout: parseInt(process.env.WEBHOOK_TIMEOUT) || 2400000
      }
    );

    job.status = 'processing';
    job.retriedAt = new Date().toISOString();
    job.retryCount = (job.retryCount || 0) + 1;

    await req.app.locals.redisClient.setEx(
      `job:${jobId}`,
      parseInt(process.env.REDIS_TTL) || 7200,
      JSON.stringify(job)
    );

    res.json({
      success: true,
      jobId,
      status: 'processing',
      message: 'Retry initiated',
      retryCount: job.retryCount
    });

  } catch (error) {
    logger.error('Webhook retry error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retry video generation',
      message: error.message
    });
  }
});

module.exports = router;