const { OpenAIClient, AzureKeyCredential } = require('@azure/openai');
const logger = require('../utils/logger');

class AzureOpenAIService {
  constructor() {
    this.client = new OpenAIClient(
      process.env.AZURE_OPENAI_ENDPOINT,
      new AzureKeyCredential(process.env.AZURE_OPENAI_API_KEY)
    );
    this.deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT;
  }

  async resolveAIDecisions(formData) {
    const decisionFields = this.extractAIDecisionFields(formData);

    // If no AI decisions needed, return original data
    if (Object.keys(decisionFields).length === 0) {
      return formData;
    }

    console.log('AI Decision fields to resolve:', decisionFields);

    const systemPrompt = `You are an expert creative director specializing in video marketing and brand storytelling.
Your role is to make intelligent creative decisions that align with brand identity, target audience, and campaign objectives.
You understand the nuances of visual storytelling, emotional resonance, and audience engagement.

KEY PRINCIPLES:
1. Brand Consistency: Every decision must align with the brand's core values and messaging
2. Audience Relevance: Choices should resonate with the specified target demographic
3. Emotional Impact: Select options that create the desired emotional journey
4. Visual Coherence: Ensure all elements work together harmoniously
5. Campaign Effectiveness: Optimize for the stated business goal`;

    const contextPrompt = `Based on the following campaign context, make intelligent creative decisions for the unspecified fields.

CAMPAIGN CONTEXT:
====================
Brand/Entity: ${formData.brand || 'Not specified'}
Primary Goal: ${formData.goal || 'Not specified'}
Target Audience: ${formData.targetAudience || 'Not specified'}
Main Message: ${formData.mainMessage || 'Not specified'}
Desired Emotions: ${formData.emotions ? formData.emotions.join(', ') : 'Not specified'}
Visual Style: ${formData.style || 'Not specified'}
Product/Service: ${formData.product || 'Not specified'}
Language: ${formData.language || 'English'}

DECISIONS NEEDED:
====================
${Object.entries(decisionFields).map(([field, context]) => `
${field}: ${context}`).join('\n')}

INSTRUCTIONS:
====================
For each field that needs a decision:
1. Analyze the campaign context thoroughly
2. Consider the brand personality and target audience preferences
3. Ensure consistency with the overall campaign tone
4. Make creative choices that enhance the narrative impact
5. If character-related, create a compelling persona that embodies the brand values

Provide your decisions in JSON format with clear, actionable descriptions.
Each decision should include a brief rationale explaining why it's the best choice for this campaign.`;

    try {
      const response = await this.client.getChatCompletions(
        this.deploymentName,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: contextPrompt }
        ],
        {
          temperature: 0.7,
          maxTokens: 1500,
          topP: 0.9,
          frequencyPenalty: 0.3,
          presencePenalty: 0.3
        }
      );

      const responseContent = response.choices[0].message.content;
      console.log('AI Decision response:', responseContent);

      // Try to parse as JSON, if it fails, return original data
      let decisions = {};
      try {
        decisions = JSON.parse(responseContent);
      } catch (parseError) {
        console.error('Failed to parse AI decisions as JSON, using original data');
        logger.warn('AI response was not valid JSON:', responseContent);
      }

      return { ...formData, ...decisions };
    } catch (error) {
      logger.error('Error resolving AI decisions:', error);
      console.error('Full error details:', error.message, error.response?.data);
      throw new Error('Failed to resolve AI decisions: ' + error.message);
    }
  }

  async generateCharacterPrompts(formData) {
    const systemPrompt = `You are an expert character designer specializing in AI image generation prompts.
Your role is to create detailed, precise character descriptions that will be used to generate consistent character images.

Based on the campaign context, create character prompts that:
1. Align with the brand identity and values
2. Appeal to the target audience
3. Support the emotional tone and style
4. Are detailed enough for consistent image generation
5. Include appearance, clothing, expression, and pose details`;

    const userPrompt = `Create character image generation prompts for this campaign:

CAMPAIGN CONTEXT:
==================
Brand: ${formData.brand}
Goal: ${formData.goal}
Target Audience: ${formData.targetAudience}
Main Message: ${formData.mainMessage}
Emotions: ${formData.emotions ? formData.emotions.join(', ') : 'Professional'}
Visual Style: ${formData.style}
Character Description: ${formData.characterDescription || 'Let AI decide'}

INSTRUCTIONS:
==================
Determine how many distinct characters are needed (1-3 maximum).
For each character, provide:
1. A name/role identifier
2. A detailed image generation prompt (50-100 words)
3. Their narrative purpose

Format as JSON array:
[
  {
    "id": 1,
    "name": "Character Name/Role",
    "imagePrompt": "Detailed appearance description for AI image generation",
    "purpose": "Their role in the narrative"
  }
]`;

    try {
      const response = await this.client.getChatCompletions(
        this.deploymentName,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        {
          temperature: 0.7,
          maxTokens: 800,
          topP: 0.9
        }
      );

      const content = response.choices[0].message.content;
      logger.info('Character prompts generated:', content);

      try {
        return JSON.parse(content);
      } catch (e) {
        // Fallback if JSON parsing fails
        return [{
          id: 1,
          name: "Main Presenter",
          imagePrompt: formData.characterDescription || "Professional presenter in modern business attire",
          purpose: "Brand representative and narrator"
        }];
      }
    } catch (error) {
      logger.error('Error generating character prompts:', error);
      throw error;
    }
  }

  async generateSingleScene(formData, sceneNumber, characterPrompts, previousScenes = []) {
    const sceneTypes = {
      1: "Hook - Attention-grabbing opening",
      2: "Problem/Context - Establish the need",
      3: "Introduction - Present the brand/solution",
      4: "Benefits - Key value propositions",
      5: "Demonstration - Show the product/service in action",
      6: "Social Proof - Trust building",
      7: "Call to Action - Clear next steps"
    };

    const systemPrompt = `You are a master video scriptwriter creating a single 8-second scene for VEO 3.
This scene must be COMPLETELY SELF-CONTAINED with all context needed for video generation.
VEO 3 will receive this scene description without access to other scenes.`;

    const previousContext = previousScenes.length > 0
      ? `\n\nPREVIOUS SCENES FOR CONTINUITY:\n${previousScenes.map(s =>
          `Scene ${s.scene_number}: ${s.summary || s.script.substring(0, 100)}...`
        ).join('\n')}`
      : '';

    const userPrompt = `Create Scene ${sceneNumber} (${sceneTypes[sceneNumber]}) for this video:

CAMPAIGN CONTEXT:
==================
Brand: ${formData.brand}
Product/Service: ${formData.product}
Goal: ${formData.goal}
Target Audience: ${formData.targetAudience}
Main Message: ${formData.mainMessage}
Emotions: ${formData.emotions ? formData.emotions.join(', ') : 'Professional'}
Visual Style: ${formData.style}
Language: ${formData.language}

AVAILABLE CHARACTERS:
==================
${characterPrompts.map(c => `${c.name}: ${c.imagePrompt}`).join('\n\n')}
${previousContext}

SCENE ${sceneNumber} REQUIREMENTS:
==================
Type: ${sceneTypes[sceneNumber]}
Duration: EXACTLY 8 seconds
Purpose: ${sceneTypes[sceneNumber]}

OUTPUT FORMAT:
==================
{
  "sceneContext": "Complete brand, product, and style context for VEO 3",
  "charactersInScene": ["List of character names appearing in this scene"],
  "fullDescription": "Complete standalone scene description including setting, actions, mood, and all visual elements",
  "cameraShot": "Specific camera angles and movements",
  "dialogue": "Any spoken words or voiceover",
  "textOverlay": "On-screen text and positioning",
  "audioMusic": "Background music and sound effects",
  "summary": "Brief 1-line summary for continuity tracking"
}`;

    try {
      const response = await this.client.getChatCompletions(
        this.deploymentName,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        {
          temperature: 0.8,
          maxTokens: 600,
          topP: 0.95
        }
      );

      const content = response.choices[0].message.content;

      try {
        const sceneData = JSON.parse(content);
        return {
          scene_number: sceneNumber,
          script: this.formatSceneScript(sceneData),
          duration: 8,
          context: sceneData.sceneContext,
          characters: sceneData.charactersInScene.join(', '),
          fullDescription: sceneData.fullDescription,
          summary: sceneData.summary
        };
      } catch (e) {
        // Fallback formatting if JSON parsing fails
        return {
          scene_number: sceneNumber,
          script: content,
          duration: 8,
          context: `Brand: ${formData.brand}, Style: ${formData.style}`,
          characters: characterPrompts[0].name,
          fullDescription: content
        };
      }
    } catch (error) {
      logger.error(`Error generating scene ${sceneNumber}:`, error);
      throw error;
    }
  }

  formatSceneScript(sceneData) {
    return `
**SCENE CONTEXT:** ${sceneData.sceneContext}
**CHARACTERS:** ${sceneData.charactersInScene.join(', ')}
**VISUAL:** ${sceneData.fullDescription}
**CAMERA:** ${sceneData.cameraShot}
**DIALOGUE:** ${sceneData.dialogue || 'None'}
**TEXT:** ${sceneData.textOverlay || 'None'}
**AUDIO:** ${sceneData.audioMusic}
`.trim();
  }

  async generateVideoScript(formData) {
    try {
      logger.info('Starting multi-call video script generation');

      // Step 1: Generate character prompts
      logger.info('Generating character prompts...');
      const characterPrompts = await this.generateCharacterPrompts(formData);
      logger.info(`Generated ${characterPrompts.length} character(s)`);

      // Step 2: Generate scenes one by one with context accumulation
      const scenes = [];

      for (let sceneNumber = 1; sceneNumber <= 7; sceneNumber++) {
        logger.info(`Generating scene ${sceneNumber}/7...`);

        const scene = await this.generateSingleScene(
          formData,
          sceneNumber,
          characterPrompts,
          scenes // Pass all previous scenes for context
        );

        scenes.push(scene);

        // Add small delay between API calls to avoid rate limiting
        if (sceneNumber < 7) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      logger.info('Successfully generated all 7 scenes');

      // Return structured data with both character prompts and scenes
      return {
        characterPrompts,
        scenes
      };
    } catch (error) {
      logger.error('Error in multi-call video script generation:', error);

      // Fallback to single-call generation if multi-call fails
      logger.warn('Falling back to single-call generation...');
      return this.generateVideoScriptSingleCall(formData);
    }
  }

  // Fallback method using single LLM call (original approach)
  async generateVideoScriptSingleCall(formData) {
    const systemPrompt = `You are a master video scriptwriter. Create EXACTLY 7 scenes (8 seconds each) and character prompts.`;

    const scriptPrompt = `Create a 7-scene video script with character prompts:

CAMPAIGN DETAILS:
Brand: ${formData.brand}
Goal: ${formData.goal}
Target Audience: ${formData.targetAudience}
Main Message: ${formData.mainMessage}
Product: ${formData.product}
Emotions: ${formData.emotions ? formData.emotions.join(', ') : 'Professional'}
Style: ${formData.style}
Language: ${formData.language}

Generate:
1. Character prompts for image generation
2. 7 self-contained scenes for VEO 3

Format as JSON:
{
  "characterPrompts": [
    {
      "id": 1,
      "name": "Character Name",
      "imagePrompt": "Detailed appearance for image generation",
      "purpose": "Role in narrative"
    }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "context": "Brand and style context",
      "characters": "Character names in scene",
      "fullDescription": "Complete scene description",
      "script": "Formatted scene content",
      "duration": 8,
      "summary": "One-line summary"
    }
  ]
}`;

    try {
      const response = await this.client.getChatCompletions(
        this.deploymentName,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: scriptPrompt }
        ],
        {
          temperature: 0.8,
          maxTokens: 3000,
          topP: 0.95
        }
      );

      const content = response.choices[0].message.content;

      try {
        const parsed = JSON.parse(content);
        return parsed;
      } catch (parseError) {
        // If JSON parsing fails, use legacy parser
        logger.warn('JSON parsing failed, using legacy parser');
        const result = this.parseScriptIntoScenes(content);
        return result;
      }
    } catch (error) {
      logger.error('Error in single-call generation:', error);
      throw new Error('Failed to generate video script');
    }
  }

  parseScriptIntoScenes(scriptContent) {
    // First, extract character prompts
    let characterPrompts = [];
    const characterSection = scriptContent.match(/===CHARACTER PROMPTS===([\s\S]*?)(?====SCENE|$)/i);

    if (characterSection) {
      const charContent = characterSection[1];
      // Parse character information
      const charRegex = /Character\s+(\d+)\s+Name:\s*([^\n]+)\nImage Generation Prompt:\s*([^\n]+)\nAppears in Scenes:\s*([^\n]+)/gi;
      let charMatch;

      while ((charMatch = charRegex.exec(charContent)) !== null) {
        characterPrompts.push({
          id: parseInt(charMatch[1]),
          name: charMatch[2].trim(),
          imagePrompt: charMatch[3].trim(),
          appearsInScenes: charMatch[4].trim().split(',').map(s => parseInt(s.trim()))
        });
      }
    }

    // Then extract scenes with enhanced format
    const scenes = [];
    const sceneRegex = /===SCENE\s+(\d+)===([\s\S]*?)(?====SCENE|===CHARACTER|$)/gi;
    let match;

    while ((match = sceneRegex.exec(scriptContent)) !== null) {
      const sceneNumber = parseInt(match[1]);
      const sceneContent = match[2].trim();

      // Extract specific scene components
      const contextMatch = sceneContent.match(/SCENE CONTEXT:\s*([^\n]+)/i);
      const charactersMatch = sceneContent.match(/CHARACTER\(S\):\s*([^\n]+)/i);
      const fullDescMatch = sceneContent.match(/FULL SCENE DESCRIPTION:\s*([^\n]+)/i);

      scenes.push({
        scene_number: sceneNumber,
        script: this.formatSceneContent(sceneContent),
        duration: 8,
        context: contextMatch ? contextMatch[1].trim() : '',
        characters: charactersMatch ? charactersMatch[1].trim() : '',
        fullDescription: fullDescMatch ? fullDescMatch[1].trim() : sceneContent
      });
    }

    if (scenes.length === 0) {
      // Fallback parsing for unexpected format
      const fallbackScenes = scriptContent.split(/(?:SCENE\s+\d+:|Scene\s+\d+:|^\d+\.|^Scene\s+)/gm)
        .filter(s => s.trim())
        .map((content, index) => ({
          scene_number: index + 1,
          script: this.formatSceneContent(content.trim()),
          duration: 8,
          context: `Brand: ${scriptContent.match(/Brand[^:]*:\s*([^\n,]+)/i)?.[1] || ''}`,
          characters: '',
          fullDescription: content.trim()
        }));

      return { scenes: fallbackScenes.slice(0, 7), characterPrompts };
    }

    return { scenes, characterPrompts };
  }

  formatSceneContent(content) {
    const formatted = content
      .replace(/VISUAL:/gi, '**VISUAL:**')
      .replace(/AUDIO:/gi, '**AUDIO:**')
      .replace(/TEXT OVERLAY:/gi, '**TEXT:**')
      .replace(/EMOTION:/gi, '**EMOTION:**')
      .replace(/TRANSITION:/gi, '**TRANSITION:**');

    return formatted.trim();
  }

  ensureSevenScenes(scenes) {
    if (scenes.length > 7) {
      return scenes.slice(0, 7);
    }

    while (scenes.length < 7) {
      const lastScene = scenes[scenes.length - 1];
      scenes.push({
        scene_number: scenes.length + 1,
        script: `Extended scene content based on ${lastScene.script.substring(0, 50)}...`,
        duration: 8
      });
    }

    return scenes;
  }

  extractAIDecisionFields(formData) {
    const aiFields = {};

    // Check for characterOption being 'ai_decide' instead of characterDescription
    if (formData.characterOption === 'ai_decide' || formData.characterDescription === 'let_ai_decide') {
      aiFields.characterDescription = 'Create a character that embodies the brand values and appeals to the target audience';
    }

    if (formData.characterRole === 'let_ai_decide') {
      aiFields.characterRole = 'Define the character\'s role in the narrative';
    }

    if (formData.emotions === 'let_ai_decide' || (Array.isArray(formData.emotions) && formData.emotions.length === 0)) {
      // Don't set AI decision for emotions if user has selected some
      if (!formData.emotions || formData.emotions.length === 0) {
        aiFields.emotions = 'Select 2-3 emotions that best support the campaign goal';
      }
    }

    if (formData.style === 'let_ai_decide') {
      aiFields.style = 'Choose a visual style that resonates with the target audience';
    }

    return aiFields;
  }

  async regenerateScene(metadata, sceneNumber, customPrompt) {
    const systemPrompt = `You are a master video scriptwriter creating a single scene for a video.
This scene must be exactly 8 seconds of content and fit seamlessly within a larger narrative.

Context for the video:
- Brand: ${metadata.brand}
- Goal: ${metadata.goal}
- Target Audience: ${metadata.targetAudience}
- Style: ${metadata.style}
- Emotions: ${metadata.emotions?.join(', ')}`;

    const userPrompt = customPrompt || `Generate Scene ${sceneNumber} for the video.
This is scene ${sceneNumber} of 7 total scenes.

Requirements:
- Duration: Exactly 8 seconds
- Include visual descriptions, dialogue/voiceover, and text overlays
- Maintain consistency with the brand and campaign goals
- Create engaging content that flows naturally`;

    try {
      const response = await this.client.getChatCompletions(
        this.deploymentName,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        {
          temperature: 0.8,
          maxTokens: 500,
          topP: 0.95
        }
      );

      return {
        scene_number: sceneNumber,
        script: response.choices[0].message.content.trim(),
        duration: 8
      };
    } catch (error) {
      logger.error('Error regenerating scene:', error);
      throw new Error('Failed to regenerate scene');
    }
  }

  async validateScript(scenes) {
    const issues = [];

    if (scenes.length !== 7) {
      issues.push(`Expected 7 scenes, got ${scenes.length}`);
    }

    scenes.forEach((scene, index) => {
      if (!scene.script || scene.script.length < 50) {
        issues.push(`Scene ${index + 1} content is too short`);
      }
      if (scene.duration !== 8) {
        issues.push(`Scene ${index + 1} duration is not 8 seconds`);
      }
    });

    return {
      valid: issues.length === 0,
      issues
    };
  }
}

module.exports = new AzureOpenAIService();