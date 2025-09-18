# Enhanced Video Script Generation Implementation

## Overview
The video script generation system has been enhanced to support VEO 3 compatibility with separate character image generation prompts and self-contained scene descriptions.

## Key Improvements Implemented

### 1. Multiple LLM Calls with Context Chaining
- **Previous**: Single LLM call generating all 7 scenes at once
- **New**: Separate calls for character generation and each scene
- **Benefits**:
  - Better consistency between scenes
  - More focused generation for each component
  - Ability to retry individual elements
  - Context accumulation ensures narrative coherence

### 2. Separate Character Prompt Generation
- **Function**: `generateCharacterPrompts(formData)`
- **Purpose**: Creates detailed image generation prompts for AI character creation
- **Output Structure**:
  ```json
  {
    "id": 1,
    "name": "Character Name/Role",
    "imagePrompt": "Detailed appearance for image generation",
    "purpose": "Role in narrative"
  }
  ```
- Characters are generated BEFORE scenes to ensure consistency

### 3. Self-Contained Scene Generation
- **Function**: `generateSingleScene(formData, sceneNumber, characterPrompts, previousScenes)`
- **Key Features**:
  - Each scene includes complete brand/product context
  - Full visual descriptions that don't rely on other scenes
  - Tracks which character(s) appear in each scene
  - Maintains continuity through context passing

### 4. Enhanced Scene Structure
Each scene now contains:
- `scene_number`: Scene identifier (1-7)
- `script`: Formatted scene content
- `duration`: Always 8 seconds
- `context`: Complete brand and style context for VEO 3
- `characters`: Names of characters appearing in the scene
- `fullDescription`: Self-contained description for VEO 3
- `summary`: Brief summary for continuity tracking

### 5. Updated Webhook Payload
The webhook now receives:
```json
{
  "characterPrompts": [
    {
      "id": 1,
      "name": "Character Name",
      "imagePrompt": "Detailed prompt for image generation",
      "appearsInScenes": [1, 2, 3, 4, 5, 6, 7]
    }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "context": "Brand: X, Product: Y, Style: Z",
      "characters": "Character Name",
      "fullDescription": "Complete scene for VEO 3",
      "script": "Formatted content",
      "duration": 8
    }
  ]
}
```

### 6. Frontend Enhancements
- **New Characters Tab**: Displays all character prompts with:
  - Image generation prompts
  - Narrative purpose
  - Scene appearances
- **Scene Cards**: Now show which character(s) appear in each scene
- **VEO 3 Context**: Displays the full context that will be sent for each scene

## Architecture Changes

### Backend Services (azureOpenAIService.js)
1. **generateCharacterPrompts**: Standalone character generation
2. **generateSingleScene**: Individual scene generation with context
3. **generateVideoScript**: Orchestrates the multi-call process
4. **generateVideoScriptSingleCall**: Fallback for single-call generation

### API Routes (scriptRoutes.js)
- Updated to handle new response structure with `characterPrompts` and `scenes`
- Maintains backward compatibility with legacy structure

### Webhook Integration (webhookRoutes.js)
- Separated character prompts from scene data
- Each scene includes self-contained context
- Character-scene associations are preserved

## Benefits of This Approach

1. **Better VEO 3 Compatibility**: Each scene contains all necessary context
2. **Improved Character Consistency**: Separate prompts ensure consistent character generation
3. **Flexibility**: Can regenerate individual scenes or characters
4. **Scalability**: Can easily add more characters or scenes
5. **Error Recovery**: Failures in one scene don't affect others
6. **Context Preservation**: Previous scenes inform subsequent ones

## Testing
Created `test-generation.js` to verify:
- Character prompt generation
- Sequential scene generation with context
- Proper structure of webhook payload
- Character-scene associations

## Next Steps
To use the system:
1. Install backend dependencies: `cd backend && npm install`
2. Start the backend: `npm start`
3. Start the frontend: `cd frontend && npm start`
4. Access the application and test the enhanced generation

The system now properly separates character image generation prompts from scene descriptions, allowing the n8n workflow to:
1. Generate character images using the character prompts
2. Use those images as references when generating each scene with VEO 3
3. Maintain consistency across all scenes while keeping them self-contained