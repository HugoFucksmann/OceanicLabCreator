import {
  Image,
  Video,
  Sparkles,
  BookOpen,
  BrainCircuit,
  Wand2,
  Film,
  Zap
} from 'lucide-react';

export const getTools = (t) => {
  return [
    {
      icon: Image,
      title: t ? t('tools.imageGeneration.title') : 'Image Generation',
      description: t ? t('tools.imageGeneration.description') : 'Create stunning images with Nanobanana model',
      path: '/tools/image',
    },
    {
      icon: Video,
      title: t ? t('tools.videoGeneration.title') : 'Video Generation',
      description: t ? t('tools.videoGeneration.description') : 'Bring ideas to life with Veo',
      path: '/tools/video',
    },
    {
      icon: Sparkles,
      title: t ? t('tools.chatEdit.title') : 'Chat Edit',
      description: t ? t('tools.chatEdit.description') : 'Refine creations using natural language',
      isBeta: true,
      path: '/tools/image-edit',
    },
    {
      icon: Film,
      title: t ? t('tools.videoEdit.title') : 'Video Edit',
      description: t ? t('tools.videoEdit.description') : 'Enhance and transform existing videos',
      isBeta: true,
      path: '/tools/video-edit',
    },
  ];
};

export const getPromptGuides = (t) => {
  return [
    {
      icon: BrainCircuit,
      title: t ? t('promptGuides.guides.anatomy.title') : 'Anatomy of a Perfect Prompt',
      description: t ? t('promptGuides.guides.anatomy.description') : 'Master the fundamental structure to communicate with AI.',
      category: t ? t('promptGuides.guides.anatomy.category') : "Basics",
      readTime: t ? t('promptGuides.guides.anatomy.readTime') : "3 min",
      content: [
        {
          type: 'paragraph',
          text: 'Writing a prompt is like giving directions to a highly skilled artist who has never seen the world. To get exactly what you want, you need to be specific. A perfect prompt typically follows this structure:',
        },
        {
          type: 'list',
          items: [
            "<strong>Subject:</strong> What is the main focus? (e.g., A warrior, a cat).",
            "<strong>Medium:</strong> Is it a photo, a painting, a 3D render?",
            "<strong>Style:</strong> Artist names, art movements (Cyberpunk, Minimalist).",
            "<strong>Lighting:</strong> Cinematic, natural, neon, golden hour.",
            "<strong>Color Palette:</strong> Vibrant, pastel, monochrome, dark and moody.",
            "<strong>Composition:</strong> Wide angle, macro, birds-eye view."
          ]
        },
        {
          type: 'subtitle',
          text: 'The Formula in Action',
        },
        {
          type: 'paragraph',
          text: "Let's look at how adding these elements transforms a basic idea into a masterpiece.",
        },
        {
          type: 'prompt-box',
          label: 'Weak Prompt',
          text: 'A picture of a dog in a city.',
        },
        {
          type: 'prompt-box',
          label: 'Pro Prompt',
          text: 'Close-up portrait of a Shiba Inu wearing a reflective raincoat, standing in a rainy Tokyo street at night, neon lights reflecting in puddles, cyberpunk aesthetic, shot on Sony A7R IV, 85mm lens, cinematic bokeh, highly detailed fur texture.',
        },
        {
          type: 'tip',
          text: "Pro Tip: Order matters. Put the most important subjects and styles at the very beginning of your prompt.",
        },
      ],
    },
    {
      icon: Wand2,
      title: t ? t('promptGuides.guides.nanobanana.title') : 'Mastering Images with Nanobanana',
      description: t ? t('promptGuides.guides.nanobanana.description') : 'Unlock the full potential of our proprietary Nanobanana model.',
      category: t ? t('promptGuides.guides.nanobanana.category') : "Image Gen",
      readTime: t ? t('promptGuides.guides.nanobanana.readTime') : "5 min",
      content: [
        {
          type: 'paragraph',
          text: 'Nanobanana is designed to understand natural language but excels when you use descriptive adjectives regarding texture and atmosphere. Unlike older models, it pays close attention to lighting keywords.',
        },
        {
          type: 'subtitle',
          text: 'Key Features to Leverage',
        },
        {
          type: 'list',
          items: [
            "<strong>Texture Keywords:</strong> Words like 'rough', 'polished', 'fluffy', or 'iridescent' have strong weights in Nanobanana.",
            "<strong>Negative Prompting:</strong> Use this to clean up your image. Standard negatives like 'blur', 'distortion', or 'watermarks' work best.",
            "<strong>Aspect Ratios:</strong> Don't forget to define the frame. Use --ar 16:9 for cinematic or --ar 9:16 for social media.",
          ]
        },
        {
          type: 'subtitle',
          text: 'Example: High-End Photorealism',
        },
        {
          type: 'prompt-box',
          label: 'Prompt',
          text: 'Hyper-realistic editorial fashion shot of a model with avant-garde makeup, intricate geometric patterns painted on face, studio lighting with softbox, 8k resolution, raw photo, sharp focus on eyes, neutral background --ar 2:3',
        },
        {
          type: 'prompt-box',
          label: 'Negative Prompt',
          text: 'cartoon, 3d render, drawing, illustration, low quality, grainy, blurred, oversaturated, deformed hands, extra fingers.',
        },
        {
          type: 'tip',
          text: "Nanobanana Secret: Adding 'unreal engine 5 render' or 'octane render' can surprisingly boost the lighting quality even in photorealistic requests.",
        },
      ],
    },
    {
      icon: Video,
      title: t ? t('promptGuides.guides.veo.title') : 'Video Creation with Veo',
      description: t ? t('promptGuides.guides.veo.description') : 'Create stunning motion graphics and cinematic clips using Veo.',
      category: t ? t('promptGuides.guides.veo.category') : "Video Gen",
      readTime: t ? t('promptGuides.guides.veo.readTime') : "4 min",
      content: [
        {
          type: 'paragraph',
          text: 'Video generation requires a different mindset. You are not just describing a scene; you are describing time and movement. Veo needs to know "what happens next" and how the camera behaves.',
        },
        {
          type: 'subtitle',
          text: 'Camera Vocabulary',
        },
        {
          type: 'paragraph',
          text: 'Static videos are boring. Use specific camera terminologies to direct the AI:',
        },
        {
          type: 'list',
          items: [
            "<strong>Pan Right/Left:</strong> Moves the camera horizontally.",
            "<strong>Tilt Up/Down:</strong> Moves the camera vertically.",
            "<strong>Zoom In/Out:</strong> Changes the focal length dynamically.",
            "<strong>Tracking Shot:</strong> Follows the subject physically.",
            "<strong>FPV Drone:</strong> Fast, flying movement."
          ]
        },
        {
          type: 'subtitle',
          text: 'Example: The Action Shot',
        },
        {
          type: 'paragraph',
          text: 'Notice how we describe the motion of the subject AND the camera.',
        },
        {
          type: 'prompt-box',
          label: 'Cinematic Video Prompt',
          text: 'A red vintage sports car drifting around a sharp corner on a race track, smoke coming from tires, dust particles in the air, sunset lighting. Camera follows the car (tracking shot) low to the ground, slight slow motion effect, high fidelity, 4k resolution.',
        },
        {
          type: 'tip',
          text: 'Consistency is key. Keep your video prompts slightly shorter than image prompts to prevent the AI from hallucinating too many morphing details during movement.',
        },
      ],
    },
  ];
};