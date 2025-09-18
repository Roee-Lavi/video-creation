# Video Script Generator Project

## Project Overview
This application generates 7-scene video scripts (8 seconds per scene) and triggers an n8n workflow via webhook to create AI-generated videos. Users fill out a comprehensive form, receive an AI-generated script they can edit, and ultimately receive a completed video.

## Architecture

### Frontend
- **Form Interface**: Multi-section form collecting brand, character, message, and style preferences
- **Script Preview/Editor**: Allows users to review and modify the generated 7-scene script before submission
- **Video Display**: Shows the final video and provides download functionality

### Backend
- **LLM Integration**: Azure OpenAI API for intelligent script generation
- **Two-Stage Processing**:
  1. **Decision Stage**: Resolves "let AI decide" fields based on form context
  2. **Script Generation Stage**: Creates the 7-scene script
- **Webhook Integration**: Sends formatted JSON to n8n workflow
- **Long-polling/Timeout Handler**: Manages 10-40 minute video generation wait time

## Data Flow

```
1. User fills form → 
2. Backend processes "let AI decide" fields → 
3. LLM generates 7-scene script → 
4. User reviews/edits script → 
5. Webhook triggers n8n → 
6. Wait for video generation (10-40 min) → 
7. Display video with download option
```

## Form Structure

### 1. General Context
- **Brand/Company/Person/Business**: Text input for entity identification
- **Main Goal**: Dropdown/radio (awareness, sales, branding, personal intro)
- **Target Audience**: Text input with examples (young professionals, families, CEOs, teens)

### 2. Character & Visual Identity
- **Character Image**: 
  - Option A: Upload image → provides `image_url`
  - Option B: Text description
  - Option C: "Let AI decide" → AI generates description
- **Character Role/Personality**: Text input or "let AI decide"

### 3. Message & Storyline
- **Main Message/Slogan**: Text input (required)
- **Emotions**: Multi-select or dropdown (inspiring, fun, professional, dramatic, playful)
- **Script Approach**:
  - Provide full script
  - Let AI create it

### 4. Product/Service Details
- **Product/Service/Idea**: Text description
- **Scene Appearance**: Radio (all scenes / specific scenes)
- **Product Image/Logo**: Optional file upload

### 5. Style & Branding
- **Brand Guidelines**: Yes/No with optional file upload
- **Brand Colors & Fonts**: Color pickers and font selectors
- **Video Style**: Dropdown (cinematic, animated, minimal, playful, elegant, modern)

### 6. Output & Constraints
- **Language**: Dropdown for script language selection

## Webhook JSON Structure

```json
{
  "scenes": [
    {
      "scene_number": 1,
      "script": "Scene 1 script text (8 seconds)"
    },
    {
      "scene_number": 2,
      "script": "Scene 2 script text (8 seconds)"
    },
    {
      "scene_number": 3,
      "script": "Scene 3 script text (8 seconds)"
    },
    {
      "scene_number": 4,
      "script": "Scene 4 script text (8 seconds)"
    },
    {
      "scene_number": 5,
      "script": "Scene 5 script text (8 seconds)"
    },
    {
      "scene_number": 6,
      "script": "Scene 6 script text (8 seconds)"
    },
    {
      "scene_number": 7,
      "script": "Scene 7 script text (8 seconds)"
    }
  ],
  "character": {
    "use_uploaded_image": true,
    "image_url": "https://example.com/image.jpg",
    "description": "Character description if AI-generated"
  },
  "metadata": {
    "brand": "Company Name",
    "goal": "sales",
    "target_audience": "young professionals",
    "emotions": ["inspiring", "professional"],
    "style": "cinematic",
    "language": "en"
  }
}
```

## LLM Prompts Structure

### Stage 1: Decision Resolution Prompt
For fields marked "let AI decide", use context from other form fields to make intelligent decisions.

**Example prompt template:**
```
Based on the following context:
- Brand: {brand}
- Goal: {goal}
- Target Audience: {target_audience}
- Main Message: {main_message}
- Emotions: {emotions}
- Style: {style}

Please decide on the following:
[List of "let AI decide" fields]

Provide decisions that align with the brand identity and campaign goals.
```

### Stage 2: Script Generation Prompt
Generate exactly 7 scenes, each designed for 8 seconds of video content.

**Example prompt template:**
```
Create a 7-scene video script with the following specifications:
- Each scene: exactly 8 seconds of content
- Total duration: 56 seconds
- Brand: {brand}
- Goal: {goal}
- Target Audience: {target_audience}
- Main Message: {main_message}
- Character: {character_description}
- Product: {product_details}
- Emotions: {emotions}
- Style: {style}
- Language: {language}

Format the output as 7 distinct scenes, clearly separated and numbered.
Each scene should include:
- Visual description
- Dialogue/text overlay
- Key action/movement

IMPORTANT: Structure the output so each scene can be parsed as a separate string.
Use clear delimiters like "SCENE 1:", "SCENE 2:", etc.
```

## Technical Requirements

### Frontend
- **Framework**: React/Vue/Angular (with form validation)
- **State Management**: For form data and script editing
- **Video Player**: HTML5 video player with download functionality
- **Loading States**: Progress indicators for long webhook wait

### Backend
- **API Framework**: Node.js/Express, Python/FastAPI, or similar
- **LLM Integration**: Azure OpenAI SDK
- **Webhook Client**: Axios/Fetch with extended timeout configuration
- **Response Parsing**: Robust parser for LLM output to extract 7 scenes
- **Error Handling**: Retry logic for LLM calls and webhook timeouts

### Key Implementation Considerations

1. **Timeout Management**: 
   - Implement polling or WebSocket for long video generation wait
   - Consider background job queue for webhook calls
   - Provide user with status updates during generation

2. **Scene Parsing**:
   - Use consistent delimiters in LLM prompt
   - Implement fallback parsing strategies
   - Validate that exactly 7 scenes are extracted

3. **Image Handling**:
   - Secure image upload and storage
   - Generate signed URLs for webhook consumption
   - Handle both uploaded and AI-described characters

4. **User Experience**:
   - Save form progress (localStorage/session)
   - Allow script regeneration without re-filling form
   - Provide clear feedback during long operations

5. **Error Recovery**:
   - Graceful handling of LLM failures
   - Webhook timeout recovery
   - User notification system for failures

## Development Phases

### Phase 1: Core Functionality
- Basic form implementation
- Azure OpenAI integration
- Simple script generation
- Manual webhook testing

### Phase 2: Enhanced Features
- "Let AI decide" logic
- Script preview and editing
- Image upload handling
- Basic error handling

### Phase 3: Production Ready
- Robust timeout management
- Advanced error recovery
- Progress indicators
- Video display and download
- Form data persistence

### Phase 4: Optimizations
- Caching strategies
- Batch processing options
- Analytics integration
- A/B testing for prompts

## Environment Variables

```env
AZURE_OPENAI_API_KEY=xxx
AZURE_OPENAI_ENDPOINT=xxx
AZURE_OPENAI_DEPLOYMENT=xxx
WEBHOOK_URL=xxx
WEBHOOK_TIMEOUT=2400000  # 40 minutes in ms
IMAGE_UPLOAD_BUCKET=xxx
MAX_FILE_SIZE=10485760  # 10MB
ALLOWED_IMAGE_TYPES=image/jpeg,image/png,image/webp
```

## Success Metrics
- Script generation success rate
- Average time to video completion
- User edit rate on generated scripts
- Video download/share rate
- Form abandonment rate

## Security Considerations
- Validate all form inputs
- Sanitize text before LLM processing
- Secure image upload with virus scanning
- Rate limiting on API endpoints
- Authentication for webhook callbacks
- CORS configuration for frontend