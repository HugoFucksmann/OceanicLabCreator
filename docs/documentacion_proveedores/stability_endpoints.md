# StabilityAI API Documentation - Updated

## Base Configuration
- **Base URL**: `https://api.stability.ai`
- **Authentication**: `Authorization: Bearer sk-YOUR_API_KEY`

## Image Generation

### Stable Image Ultra
**Endpoint**: `POST /v2beta/stable-image/generate/ultra`

**Headers**:
```
Authorization: Bearer sk-YOUR_API_KEY
Accept: image/*
Content-Type: multipart/form-data
```

**Parameters**:
- `prompt` (string, required): Image description
- `aspect_ratio` (string, optional): "21:9", "16:9", "3:2", "5:4", "1:1", "4:5", "2:3", "9:16", "9:21". Default: "1:1"
- `negative_prompt` (string, optional): What to avoid
- `style_preset` (string, optional): Style guide (e.g., "photographic", "anime")
- `image` (file, optional): For image-to-image mode
- `strength` (number, **required if image is provided**): For image-to-image mode
- `seed` (integer, optional): Random seed. Default: 0
- `output_format` (string, optional): "jpeg", "png", "webp". Default: "png"

### Stable Diffusion 3.5
**Endpoint**: `POST /v2beta/stable-image/generate/sd3`

**Headers**: Same as Ultra

**Parameters**:
- `prompt` (string, required): Image description
- `model` (string, required): "sd3.5-large", "sd3.5-large-turbo", "sd3.5-flash" or "sd3.5-medium"
- `mode` (string, optional): "text-to-image" or "image-to-image". Default: "text-to-image"
- `image` (file, optional): For image-to-image mode
- `strength` (number, optional): For image-to-image mode. **For Flash model: recommended 0.94-0.97**
- `style_preset` (string, optional): Style guide (e.g., "photographic", "anime")
- `cfg_scale` (number, optional): Prompt adherence control. **Default: 4 (Large/Medium), 1 (Turbo/Flash)**
- `aspect_ratio`, `negative_prompt`, `seed`, `output_format`: Same as Ultra

## Image Upscaling

### Fast Upscaler
**Endpoint**: `POST /v2beta/stable-image/upscale/fast`

**Parameters**:
- `image` (file, required): Image to upscale
- `output_format` (string, optional): "jpeg", "png", "webp". Default: "png"

### Conservative Upscaler
**Endpoint**: `POST /v2beta/stable-image/upscale/conservative`

**Parameters**:
- `image` (file, required): Image to upscale
- `prompt` (string, required): Image description
- `creativity` (number, optional): 0.2-0.5. Default: 0.35
- `negative_prompt` (string, optional): What to avoid
- `seed`, `output_format`: Same as above

### Creative Upscale (Async)
**Endpoint**: `POST /v2beta/stable-image/upscale/creative`

**Parameters**:
- `image` (file, required): Image to upscale
- `prompt` (string, required): Image description
- `creativity` (number, optional): 0.1-0.5. Default: 0.3
- `style_preset` (string, optional): Style guide
- `negative_prompt` (string, optional): What to avoid
- `seed`, `output_format`: Same as above

**Response**: Returns `{"id": "generation_id"}`

**Get Result**: `GET /v2beta/results/{id}`

## Image Editing

### Erase Object
**Endpoint**: `POST /v2beta/stable-image/edit/erase`

**Parameters**:
- `image` (file, required): Original image
- `mask` (file, optional): B&W mask (white = erase area)
- `grow_mask` (number, optional): Expand and smooth mask edges. **Default: 5**
- `seed`, `output_format`: Standard parameters

### Inpaint
**Endpoint**: `POST /v2beta/stable-image/edit/inpaint`

**Parameters**:
- `image` (file, required): Original image
- `prompt` (string, required): What to generate in masked area
- `mask` (file, optional): B&W mask (white = fill area)
- `grow_mask` (number, optional): Expand and smooth mask edges. **Default: 5**
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Outpaint
**Endpoint**: `POST /v2beta/stable-image/edit/outpaint`

**Parameters**:
- `image` (file, required): Original image
- `left`, `right`, `up`, `down` (integer, optional): Pixels to expand (0-2000)
- `prompt` (string, optional): Content description
- `creativity` (number, optional): Add additional details. **Range: 0-1. Default: 0.5**
- `style_preset` (string, optional): Style guide
- `seed`, `output_format`: Standard parameters

### Remove Background
**Endpoint**: `POST /v2beta/stable-image/edit/remove-background`

**Parameters**:
- `image` (file, required): Input image
- `output_format` (string, optional): "png", "webp". Default: "png"

### Search and Recolor
**Endpoint**: `POST /v2beta/stable-image/edit/search-and-recolor`

**Parameters**:
- `image` (file, required): Original image
- `prompt` (string, required): Object with new color (e.g., "red car")
- `select_prompt` (string, required): Object to select (e.g., "car")
- `grow_mask` (number, optional): Expand and smooth mask edges. **Default: 3**
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Search and Replace
**Endpoint**: `POST /v2beta/stable-image/edit/search-and-replace`

**Parameters**:
- `image` (file, required): Original image
- `prompt` (string, required): Scene with replaced object
- `search_prompt` (string, required): Object to replace
- `grow_mask` (number, optional): Expand and smooth mask edges. **Default: 3**
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Replace Background & Relight (Async)
**Endpoint**: `POST /v2beta/stable-image/edit/replace-background-and-relight`

**Parameters**:
- `subject_image` (file, required): Subject image
- `background_prompt` (string, optional): New background description
- `background_reference` (file, optional): Background reference image
- `foreground_prompt` (string, optional): Subject description to prevent color bleeding
- `light_source_direction` (string, optional): "left", "right", "above", "below"
- `light_reference` (file, optional): Lighting reference image
- `light_source_strength` (number, optional): Light source strength. **Default: 0.3**
- `preserve_original_subject` (number, optional): Original subject overlay control. **Default: 0.6**
- `negative_prompt` (string, optional): What to avoid
- `seed` (integer, optional): Random seed
- `output_format`: Standard parameter

**Note**: Must provide either `background_prompt` OR `background_reference`  
**Note**: `light_source_strength` requires `light_reference` OR `light_source_direction`

**Response**: Async - returns ID for result polling

## Image Control

### Sketch
**Endpoint**: `POST /v2beta/stable-image/control/sketch`

**Parameters**:
- `image` (file, required): Sketch image
- `prompt` (string, required): Final image description
- `control_strength` (number, optional): 0-1. Default: 0.7
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Structure
**Endpoint**: `POST /v2beta/stable-image/control/structure`

**Parameters**:
- `image` (file, required): Structure reference image
- `prompt` (string, required): New image description
- `control_strength` (number, optional): 0-1. Default: 0.7
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Style Guide
**Endpoint**: `POST /v2beta/stable-image/control/style`

**Parameters**:
- `image` (file, required): Style reference image
- `prompt` (string, required): New image description
- `fidelity` (number, optional): Style closeness 0-1. Default: 0.5
- `aspect_ratio` (string, optional): Image proportion
- `style_preset` (string, optional): Style guide
- `negative_prompt`, `seed`, `output_format`: Standard parameters

### Style Transfer
**Endpoint**: `POST /v2beta/stable-image/control/style-transfer`

**Parameters**:
- `init_image` (file, required): Content image
- `style_image` (file, required): Style reference image
- `prompt` (string, optional): Text description
- `negative_prompt` (string, optional): What to avoid
- `style_strength` (number, optional): 0-1. Default: 1
- `composition_fidelity` (number, optional): 0-1. Default: 0.9
- `change_strength` (number, optional): How much to change original image. **Default: 0.9**
- `seed` (integer, optional): Random seed
- `output_format`: Standard parameter

## 3D Generation

### Stable Fast 3D
**Endpoint**: `POST /v2beta/3d/stable-fast-3d`

**Parameters**:
- `image` (file, required): 2D input image
- `texture_resolution` (string, optional): "512", "1024", "2048". Default: "1024"
- `foreground_ratio` (number, optional): Object padding 0.1-1. Default: 0.85
- `remesh` (string, optional): Mesh algorithm "triangle" or "quad". **Default: "none"**
- `vertex_count` (integer, optional): Vertex limit. **Default: -1**

### Stable Point Aware 3D
**Endpoint**: `POST /v2beta/3d/stable-point-aware-3d`

**Parameters**:
- `image` (file, required): 2D input image
- `texture_resolution` (string, optional): "512", "1024", "2048". Default: "1024"
- `guidance_scale` (number, optional): Detail level 1-10. Default: 3
- `foreground_ratio` (number, optional): Object padding **1-2**. **Default: 1.3**
- `remesh` (string, optional): Mesh algorithm "triangle" or "quad". **Default: "none"**
- `target_type` (string, optional): Mesh simplification type. **Default: "none"**
- `target_count` (integer, optional): Mesh simplification count. **Default: 1000**
- `seed` (integer, optional): Random seed. Default: 0

## Response Handling

### Synchronous Endpoints
- **Success**: HTTP 200 with image data
- **Error**: HTTP 4xx/5xx with JSON error details

### Asynchronous Endpoints
- **Initial Response**: HTTP 200 with `{"id": "generation_id"}`
- **Polling**: `GET /v2beta/results/{id}`
  - **Processing**: HTTP 202
  - **Complete**: HTTP 200 with image data
  - **Error**: HTTP 4xx/5xx with error details

## File Handling
- Use `multipart/form-data` for all file uploads
- Supported image formats: JPEG, PNG, WebP
- 3D output format: GLB (Content-Type: `model/gltf-binary`)

## Async Endpoints Polling
For Creative Upscale and Replace Background & Relight:
1. Initial call returns `{"id": "generation_id"}`  
2. Poll `GET /v2beta/results/{id}` (recommended: every 10+ seconds)
3. HTTP 202 = still processing, HTTP 200 = complete