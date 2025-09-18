const express = require('express');
const { body, validationResult } = require('express-validator');
const azureOpenAIService = require('../services/azureOpenAIService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const scriptValidation = [
  body('brand').notEmpty().trim().withMessage('Brand is required'),
  body('goal').isIn(['awareness', 'sales', 'branding', 'personal_intro']).withMessage('Invalid goal'),
  body('targetAudience').notEmpty().trim().withMessage('Target audience is required'),
  body('mainMessage').notEmpty().trim().withMessage('Main message is required'),
  body('product').notEmpty().trim().withMessage('Product/service description is required'),
  body('language').optional().isIn(['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ja', 'zh', 'ko']),
  body('style').optional().isIn(['cinematic', 'animated', 'minimal', 'playful', 'elegant', 'modern', 'let_ai_decide']),
  body('emotions').optional().isArray().withMessage('Emotions must be an array')
];

router.post('/generate', scriptValidation, async (req, res) => {
  try {
    console.log('Received request body:', JSON.stringify(req.body, null, 2));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const scriptId = uuidv4();
    const startTime = Date.now();

    logger.info(`Generating script ${scriptId} for brand: ${req.body.brand}`);

    let resolvedData;
    try {
      resolvedData = await azureOpenAIService.resolveAIDecisions(req.body);
    } catch (error) {
      console.error('Error resolving AI decisions:', error);
      throw error;
    }

    let scriptResult;
    try {
      scriptResult = await azureOpenAIService.generateVideoScript(resolvedData);
    } catch (error) {
      console.error('Error generating video script:', error);
      throw error;
    }

    // Handle both new structure (with characterPrompts) and legacy structure
    let scenes, characterPrompts;
    if (scriptResult.scenes && scriptResult.characterPrompts) {
      // New structure with separate character prompts
      scenes = scriptResult.scenes;
      characterPrompts = scriptResult.characterPrompts;
      logger.info(`Generated ${characterPrompts.length} characters and ${scenes.length} scenes`);
    } else if (Array.isArray(scriptResult)) {
      // Legacy structure - array of scenes
      scenes = scriptResult;
      characterPrompts = [];
    } else {
      // Fallback
      scenes = scriptResult.scenes || [];
      characterPrompts = scriptResult.characterPrompts || [];
    }

    const validation = await azureOpenAIService.validateScript(scenes);
    if (!validation.valid) {
      logger.warn(`Script validation issues for ${scriptId}:`, validation.issues);
    }

    const generationTime = Date.now() - startTime;
    logger.info(`Script ${scriptId} generated in ${generationTime}ms`);

    if (req.app.locals.redisClient) {
      await req.app.locals.redisClient.setEx(
        `script:${scriptId}`,
        parseInt(process.env.REDIS_TTL) || 7200,
        JSON.stringify({
          id: scriptId,
          scenes,
          characterPrompts,
          metadata: resolvedData,
          createdAt: new Date().toISOString(),
          generationTime
        })
      );
    }

    res.json({
      success: true,
      scriptId,
      scenes,
      characterPrompts,
      metadata: {
        brand: resolvedData.brand,
        goal: resolvedData.goal,
        targetAudience: resolvedData.targetAudience,
        emotions: resolvedData.emotions,
        style: resolvedData.style,
        language: resolvedData.language || 'en',
        generationTime: `${generationTime}ms`
      },
      validation
    });

  } catch (error) {
    logger.error('Script generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate script',
      message: error.message
    });
  }
});

router.post('/regenerate/:scriptId', async (req, res) => {
  try {
    const { scriptId } = req.params;
    const { sceneNumber, customPrompt } = req.body;

    if (!scriptId) {
      return res.status(400).json({ error: 'Script ID is required' });
    }

    let existingScript = null;
    if (req.app.locals.redisClient) {
      const cached = await req.app.locals.redisClient.get(`script:${scriptId}`);
      if (cached) {
        existingScript = JSON.parse(cached);
      }
    }

    if (!existingScript) {
      return res.status(404).json({ error: 'Script not found' });
    }

    logger.info(`Regenerating scene ${sceneNumber || 'all'} for script ${scriptId}`);

    if (sceneNumber) {
      const updatedScene = await azureOpenAIService.regenerateScene(
        existingScript.metadata,
        sceneNumber,
        customPrompt
      );

      existingScript.scenes[sceneNumber - 1] = updatedScene;
    } else {
      const newScenes = await azureOpenAIService.generateVideoScript(existingScript.metadata);
      existingScript.scenes = newScenes;
    }

    if (req.app.locals.redisClient) {
      await req.app.locals.redisClient.setEx(
        `script:${scriptId}`,
        parseInt(process.env.REDIS_TTL) || 7200,
        JSON.stringify(existingScript)
      );
    }

    res.json({
      success: true,
      scriptId,
      scenes: existingScript.scenes,
      regeneratedAt: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Script regeneration error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to regenerate script',
      message: error.message
    });
  }
});

router.put('/:scriptId/edit', async (req, res) => {
  try {
    const { scriptId } = req.params;
    const { scenes } = req.body;

    if (!scenes || !Array.isArray(scenes) || scenes.length !== 7) {
      return res.status(400).json({ error: 'Exactly 7 scenes are required' });
    }

    logger.info(`Editing script ${scriptId}`);

    if (req.app.locals.redisClient) {
      const cached = await req.app.locals.redisClient.get(`script:${scriptId}`);
      if (cached) {
        const existingScript = JSON.parse(cached);
        existingScript.scenes = scenes;
        existingScript.editedAt = new Date().toISOString();

        await req.app.locals.redisClient.setEx(
          `script:${scriptId}`,
          parseInt(process.env.REDIS_TTL) || 7200,
          JSON.stringify(existingScript)
        );
      }
    }

    res.json({
      success: true,
      scriptId,
      scenes,
      editedAt: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Script edit error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to edit script',
      message: error.message
    });
  }
});

router.get('/:scriptId', async (req, res) => {
  try {
    const { scriptId } = req.params;

    if (req.app.locals.redisClient) {
      const cached = await req.app.locals.redisClient.get(`script:${scriptId}`);
      if (cached) {
        const script = JSON.parse(cached);
        return res.json({
          success: true,
          ...script
        });
      }
    }

    res.status(404).json({
      success: false,
      error: 'Script not found'
    });

  } catch (error) {
    logger.error('Script retrieval error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve script',
      message: error.message
    });
  }
});

module.exports = router;