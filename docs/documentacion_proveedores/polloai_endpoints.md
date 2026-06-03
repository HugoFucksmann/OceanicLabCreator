# Video Generation APIs - Backend Integration Guide

## Runway Gen 4 Turbo API

### Base Endpoint
```
POST /generation/runway/runway-gen-4-turbo
```

### Request Body Structure (Image to Video Only)
```json
{
  "input": {
    "image": "string (required)",
    "prompt": "string (max 1000 chars, optional)",
    "length": 5|10 (default: 5),
    "aspectRatio": "16:9|9:16|1:1|4:3|3:4|21:9 (default: 16:9)",
    "seed": "number (optional)"
  },
  "webhookUrl": "string (optional)"
}
```

**Features:**
- Image-to-video only (no text-to-video)
- Professional-grade animations
- Most aspect ratio options (6 total)
- Creative video effects

---

## Hailuo 02 (Minimax) API

### Base Endpoint
```
POST /generation/minimax/minimax-hailuo-02
```

### Request Body Structure

#### Image to Video Generation
```json
{
  "input": {
    "image": "string (required)",
    "prompt": "string (max 2000 chars, optional)",
    "promptOptimizer": true|false (default: true),
    "resolution": "512P|768P|1080P (default: 768P)",
    "length": 6|10 (default: 6)
  },
  "webhookUrl": "string (optional)"
}
```

#### Text to Video Generation
```json
{
  "input": {
    "prompt": "string (required, 1-2000 chars)",
    "resolution": "768P|1080P (default: 768P)",
    "length": 6|10 (default: 6)
  },
  "webhookUrl": "string (optional)"
}
```

**Features:**
- Crystal-clear 1080P resolution
- Advanced physics handling
- Prompt optimizer feature
- 6 or 10 second generation

---

## Kling AI APIs

### Kling 2.1 Master
```
POST /generation/kling-ai/kling-v2-1-master
```

#### Image to Video Generation
```json
{
  "input": {
    "image": "string (required)",
    "prompt": "string (max 2500 chars, optional)",
    "negativePrompt": "string (max 2500 chars, optional)",
    "strength": "number (0-100, default: 50)",
    "length": 5|10 (default: 5)
  },
  "webhookUrl": "string (optional)"
}
```

#### Text to Video Generation
```json
{
  "input": {
    "prompt": "string (required, 1-2500 chars)",
    "aspectRatio": "16:9|9:16|1:1 (default: 16:9)",
    "negativePrompt": "string (max 2500 chars, optional)",
    "strength": "number (0-100, default: 50)",
    "length": 5|10 (default: 5)
  },
  "webhookUrl": "string (optional)"
}
```

### Kling 2.1 Standard
```
POST /generation/kling-ai/kling-v2-1
```

#### Image to Video Generation
```json
{
  "input": {
    "image": "string (required)",
    "prompt": "string (max 2500 chars, optional)",
    "negativePrompt": "string (max 2500 chars, optional)",
    "strength": "number (0-100, default: 50)",
    "length": 5|10 (default: 5),
    "mode": "std|pro (default: std)"
  },
  "webhookUrl": "string (optional)"
}
```

#### Text to Video Generation
```json
{
  "input": {
    "prompt": "string (required, 1-2500 chars)",
    "aspectRatio": "16:9|9:16|1:1 (default: 16:9)",
    "negativePrompt": "string (max 2500 chars, optional)",
    "strength": "number (0-100, default: 50)",
    "length": 5|10 (default: 5),
    "mode": "std|pro (default: std)"
  },
  "webhookUrl": "string (optional)"
}
```

**Features:**
- Master: Enhanced realism, smoother playback, dramatic action
- Standard: Includes mode selection (std/pro)
- Both support prompt strength control

---

## Google Veo 3 Fast API

### Base Endpoint
```
POST /generation/google/veo3-fast
```

### Authentication
- **Header**: `x-api-key` (required)
- **Type**: String

### Request Body Structure

#### Image to Video Generation
```json
{
  "input": {
    "image": "string (required)",
    "prompt": "string (1-2000 chars, optional)",
    "negativePrompt": "string (max 2000 chars, optional)",
    "length": 8 (default: 8),
    "aspectRatio": "16:9 (default: 16:9)",
    "resolution": "720p|1080p (default: 720p)",
    "seed": "number (max: 2147483647, optional)",
    "generateAudio": true|false (default: true)
  },
  "webhookUrl": "string (optional)"
}
```

#### Text to Video Generation
```json
{
  "input": {
    "prompt": "string (required, 1-2000 chars)",
    "negativePrompt": "string (max 2000 chars, optional)",
    "length": 8 (default: 8),
    "aspectRatio": "16:9 (default: 16:9)",
    "resolution": "720p|1080p (default: 720p)",
    "seed": "number (max: 2147483647, optional)",
    "generateAudio": true|false (default: true)
  },
  "webhookUrl": "string (optional)"
}
```

**Features:**
- 30% faster than standard Veo 3
- Audio generation included by default
- High-quality video output

---

## Apollo AI Pollo 1.6 API

### Base Endpoint
```
POST /generation/pollo/pollo-v1-6
```

## Authentication
- **Header**: `x-api-key` (required)
- **Type**: String
- **Description**: API key for authorization

## Request Body Structure

### Image to Video Generation
```json
{
  "input": {
    "image": "string (required)",
    "imageTail": "string (optional)",
    "prompt": "string (optional, max 1000 chars)",
    "resolution": "480p|720p|1080p (default: 480p)",
    "length": 5|10 (default: 5),
    "seed": "number (max: 2147483647, optional)"
  },
  "webhookUrl": "string (optional)"
}
```

**Image Requirements:**
- HTTPS URLs only (no base64)
- Formats: JPG, PNG, JPEG
- Aspect ratio: must be less than 1:4 or 4:1

### Text to Video Generation
```json
{
  "input": {
    "prompt": "string (required, 1-1000 chars)",
    "resolution": "480p|720p|1080p (required)",
    "length": 5|10 (default: 5),
    "aspectRatio": "16:9|9:16|4:3|3:4|1:1 (default: 16:9)",
    "seed": "number (max: 2147483647, optional)"
  },
  "webhookUrl": "string (optional)"
}
```

## Response Format
```json
{
  "taskId": "string (required)",
  "status": "waiting|succeed|failed|processing (required)"
}
```

### Backend Implementation Parameters

#### Common Headers
- `x-api-key`: API authentication key
- `Content-Type`: application/json

#### Validation Rules
**Apollo Pollo 1.6:**
- Image URLs: HTTPS only, JPG/PNG/JPEG formats
- Prompt: max 1000 chars (image-to-video optional, text-to-video 1-1000 required)
- Seed: ≤ 2147483647
- Image aspect ratio: must be < 1:4 or 4:1

**Google Veo 3 Fast:**
- Image URLs: HTTPS only, JPG/PNG/JPEG formats  
- Prompt: 1-2000 chars (required for text-to-video, optional for image-to-video)
- negativePrompt: max 2000 chars
- Seed: ≤ 2147483647
- Audio generation supported

**Runway Gen 4 Turbo:**
- Image URLs: HTTPS only, JPG/PNG/JPEG formats
- Prompt: max 1000 chars (optional)
- Image-to-video only (no text-to-video)
- Most aspect ratios: 16:9, 9:16, 1:1, 4:3, 3:4, 21:9
- Seed: optional number
- Image aspect ratio: must be < 1:4 or 4:1

**Hailuo 02 (Minimax):**
- Image URLs: HTTPS only, JPG/PNG/JPEG formats
- Prompt: max 2000 chars (required for text-to-video, optional for image-to-video)
- promptOptimizer: boolean flag
- Resolution: 512P/768P/1080P (text-to-video limited to 768P/1080P)
- Image aspect ratio: must be < 1:4 or 4:1

**Kling AI (Both versions):**
- Image URLs: HTTPS only, JPG/PNG/JPEG formats
- Prompt: max 2500 chars (required for text-to-video, optional for image-to-video) 
- negativePrompt: max 2500 chars
- Strength: 0-100 range
- Image aspect ratio: must be < 1:4 or 4:1

#### Response Format (Both APIs)
```json
{
  "taskId": "string (required)",
  "status": "waiting|succeed|failed|processing (required)"
}
```

#### Error Handling
- Invalid image format/ratio/URL
- Prompt length violations
- Seed out of range
- Invalid enum values

#### Webhook Support
- Optional `webhookUrl` parameter
- Async status updates: waiting → processing → succeed/failed