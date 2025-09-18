// Test script for the enhanced multi-call generation system
require('dotenv').config();
const azureOpenAIService = require('./services/azureOpenAIService');

async function testGeneration() {
  console.log('Testing enhanced video script generation...\n');

  const testFormData = {
    brand: 'TechFlow Solutions',
    goal: 'awareness',
    targetAudience: 'Small business owners and entrepreneurs',
    mainMessage: 'Automate your workflow and save 10 hours per week',
    product: 'AI-powered workflow automation platform',
    emotions: ['inspiring', 'professional'],
    style: 'modern',
    language: 'en',
    characterDescription: 'Professional tech consultant in smart casual attire',
    characterRole: 'Tech advisor and product expert'
  };

  try {
    console.log('Step 1: Generating character prompts...');
    const characterPrompts = await azureOpenAIService.generateCharacterPrompts(testFormData);
    console.log(`Generated ${characterPrompts.length} character(s):`);
    characterPrompts.forEach((char, i) => {
      console.log(`\nCharacter ${i + 1}: ${char.name}`);
      console.log(`Image Prompt: ${char.imagePrompt}`);
      console.log(`Purpose: ${char.purpose}`);
    });

    console.log('\n' + '='.repeat(80) + '\n');

    console.log('Step 2: Generating scenes with context chaining...');
    const result = await azureOpenAIService.generateVideoScript(testFormData);

    console.log(`\nGenerated ${result.scenes.length} scenes`);
    console.log(`Generated ${result.characterPrompts.length} character prompts`);

    console.log('\n' + '='.repeat(80) + '\n');

    console.log('SCENE DETAILS:');
    result.scenes.forEach((scene, i) => {
      console.log(`\n--- Scene ${scene.scene_number} ---`);
      console.log(`Context: ${scene.context}`);
      console.log(`Characters: ${scene.characters}`);
      console.log(`Full Description: ${scene.fullDescription?.substring(0, 200)}...`);
      console.log(`Script Preview: ${scene.script.substring(0, 150)}...`);
    });

    console.log('\n' + '='.repeat(80) + '\n');

    console.log('Webhook payload structure preview:');
    const webhookPayload = {
      characterPrompts: result.characterPrompts,
      scenes: result.scenes.map(s => ({
        scene_number: s.scene_number,
        context: s.context,
        characters: s.characters,
        fullDescription: s.fullDescription,
        script: s.script,
        duration: s.duration
      }))
    };

    console.log(JSON.stringify(webhookPayload, null, 2).substring(0, 500) + '...');

    console.log('\n✅ Test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
}

// Run the test
testGeneration();