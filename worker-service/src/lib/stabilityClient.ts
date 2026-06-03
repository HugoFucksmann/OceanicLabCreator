import axios from "axios";
import FormData from "form-data";
import { TaskData, Logger } from "@oceaniclab/shared";
import { ApiProviderError } from "./errors";

const STABILITY_API_KEY = process.env.STABILITY_API_KEY;
const STABILITY_API_HOST = "https://api.stability.ai";

if (!STABILITY_API_KEY) {
  throw new Error("Missing Stability API key.");
}

const stabilityApi = axios.create({
  baseURL: STABILITY_API_HOST,
  headers: {
    Authorization: `Bearer ${STABILITY_API_KEY}`,
  },
});

async function handleStabilityError(
  error: unknown,
  apiName: string
): Promise<never> {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      let errorData: any = error.response.data;

      if (Buffer.isBuffer(errorData)) {
        try {
          errorData = JSON.parse(errorData.toString());
        } catch (e) {
          errorData = errorData.toString("utf-8");
        }
      }

      let detailedMessage: string;
      if (
        typeof errorData === "object" &&
        errorData !== null &&
        "errors" in errorData
      ) {
        detailedMessage = `[${apiName}] API Error (Status: ${status}) - Data: ${JSON.stringify(
          errorData,
          null,
          2
        )}`;
      } else {
        detailedMessage = `[${apiName}] API Error (Status: ${status}) - Data: ${
          errorData as string
        }`;
      }
      Logger.error(detailedMessage);

      throw new ApiProviderError(detailedMessage, status, { data: errorData });
    } else if (error.request) {
      const requestError = new Error(
        `No response received from ${apiName}: ${error.message}`
      );
      Logger.error(requestError.message);
      throw requestError;
    }
  }

  const internalError = new Error(
    `Internal error while calling ${apiName}: ${
      error instanceof Error ? error.message : "An unknown error occurred"
    }`
  );
  Logger.error(internalError.message);
  throw internalError;
}

async function _makeStabilityFormRequest(
  endpoint: string,
  apiName: string,
  payload: TaskData,
  fileFields: { fieldName: string; base64Data: string }[],
  responseType: "arraybuffer" | "json" = "arraybuffer"
): Promise<Buffer | { id: string }> {
  const formData = new FormData();

  for (const fileField of fileFields) {
    if (fileField.base64Data) {
      const [header, base64Data] = fileField.base64Data.split(",");
      if (!header || !base64Data) {
        throw new Error(
          `Invalid Base64 data URI for field ${fileField.fieldName}`
        );
      }
      const imageBuffer = Buffer.from(base64Data, "base64");
      formData.append(fileField.fieldName, imageBuffer, {
        filename: `${fileField.fieldName}.png`,
      });
    }
  }

  for (const key in payload) {
    const value = payload[key as keyof TaskData];
    if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  }

  try {
    const response = await stabilityApi.post<Buffer | { id: string }>(
      endpoint,
      formData,
      {
        headers: formData.getHeaders(),
        responseType: responseType,
      }
    );
    return response.data;
  } catch (error) {
    await handleStabilityError(error, apiName);
    // This line is theoretically unreachable because handleStabilityError always throws
    // But TypeScript doesn't understand that, so we need to satisfy the return type
    throw new Error("Unexpected error after handling stability error");
  }
}

interface ApiConfig {
  endpoint: string;
  apiName: string;
  fileFields: string[];
  responseType?: "arraybuffer" | "json";
}

const stabilityApiFactory = (config: ApiConfig) => {
  return async (payload: TaskData): Promise<Buffer | { id: string }> => {
    const fileFields: { fieldName: string; base64Data: string }[] = [];
    const payloadToSend: TaskData = {};

    for (const key in payload) {
      const isFileField = config.fileFields.some(
        (field) => `${field}_base64` === key
      );
      if (isFileField) {
        const fieldName = key.replace("_base64", "");
        fileFields.push({
          fieldName,
          base64Data: payload[key as keyof TaskData] as string,
        });
      } else {
        payloadToSend[key as keyof TaskData] = payload[key as keyof TaskData];
      }
    }

    if (config.responseType !== "json") {
      payloadToSend.output_format = "png";
    }

    return _makeStabilityFormRequest(
      config.endpoint,
      config.apiName,
      payloadToSend,
      fileFields,
      config.responseType
    );
  };
};

const apiConfigs: Record<string, ApiConfig> = {
  // Generation
  generateImage: {
    endpoint: "/v2beta/stable-image/generate/sd3",
    apiName: "Generate Image",
    fileFields: ["image"],
  },
  // Upscaling
  fastUpscale: {
    endpoint: "/v2beta/stable-image/upscale/fast",
    apiName: "Fast Upscale",
    fileFields: ["image"],
  },
  conservativeUpscale: {
    endpoint: "/v2beta/stable-image/upscale/conservative",
    apiName: "Conservative Upscale",
    fileFields: ["image"],
  },
  creativeUpscale: {
    endpoint: "/v2beta/stable-image/upscale/creative",
    apiName: "Creative Upscale",
    fileFields: ["image"],
    responseType: "json",
  },
  // Editing
  erase: {
    endpoint: "/v2beta/stable-image/edit/erase",
    apiName: "Erase",
    fileFields: ["image", "mask"],
  },
  inpaint: {
    endpoint: "/v2beta/stable-image/edit/inpaint",
    apiName: "Inpaint",
    fileFields: ["image", "mask"],
  },
  outpaint: {
    endpoint: "/v2beta/stable-image/edit/outpaint",
    apiName: "Outpaint",
    fileFields: ["image"],
  },
  removeBackground: {
    endpoint: "/v2beta/stable-image/edit/remove-background",
    apiName: "Remove Background",
    fileFields: ["image"],
  },
  searchAndRecolor: {
    endpoint: "/v2beta/stable-image/edit/search-and-recolor",
    apiName: "Search and Recolor",
    fileFields: ["image"],
  },
  searchAndReplace: {
    endpoint: "/v2beta/stable-image/edit/search-and-replace",
    apiName: "Search and Replace",
    fileFields: ["image"],
  },
  replaceBackground: {
    endpoint: "/v2beta/stable-image/edit/replace-background-and-relight",
    apiName: "Replace Background",
    fileFields: ["subject_image", "background_reference", "light_reference"],
    responseType: "json",
  },
  // Control
  sketch: {
    endpoint: "/v2beta/stable-image/control/sketch",
    apiName: "Sketch Control",
    fileFields: ["image"],
  },
  structure: {
    endpoint: "/v2beta/stable-image/control/structure",
    apiName: "Structure Control",
    fileFields: ["image"],
  },
  styleGuide: {
    endpoint: "/v2beta/stable-image/control/style",
    apiName: "Style Guide Control",
    fileFields: ["image"],
  },
  styleTransfer: {
    endpoint: "/v2beta/stable-image/control/style-transfer",
    apiName: "Style Transfer",
    fileFields: ["init_image", "style_image"],
  },
  // 3D
  stableFast3D: {
    endpoint: "/v2beta/3d/stable-fast-3d",
    apiName: "Stable Fast 3D",
    fileFields: ["image"],
  },
  stablePointAware3D: {
    endpoint: "/v2beta/3d/stable-point-aware-3d",
    apiName: "Stable Point Aware 3D",
    fileFields: ["image"],
  },
};

// PUBLIC API FUNCTIONS
export const generateImage = stabilityApiFactory(apiConfigs.generateImage);

// Create and export all API functions from the factory
export const fastUpscale = stabilityApiFactory(apiConfigs.fastUpscale);
export const conservativeUpscale = stabilityApiFactory(
  apiConfigs.conservativeUpscale
);
export const creativeUpscale = stabilityApiFactory(apiConfigs.creativeUpscale);
export const eraseImage = stabilityApiFactory(apiConfigs.erase);
export const inpaintImage = stabilityApiFactory(apiConfigs.inpaint);
export const outpaintImage = stabilityApiFactory(apiConfigs.outpaint);
export const removeBackground = stabilityApiFactory(
  apiConfigs.removeBackground
);
export const searchAndRecolor = stabilityApiFactory(
  apiConfigs.searchAndRecolor
);
export const searchAndReplace = stabilityApiFactory(
  apiConfigs.searchAndReplace
);
export const replaceBackground = stabilityApiFactory(
  apiConfigs.replaceBackground
);
export const controlSketch = stabilityApiFactory(apiConfigs.sketch);
export const controlStructure = stabilityApiFactory(apiConfigs.structure);
export const controlStyleGuide = stabilityApiFactory(apiConfigs.styleGuide);
export const controlStyleTransfer = stabilityApiFactory(
  apiConfigs.styleTransfer
);
export const generateStableFast3D = stabilityApiFactory(
  apiConfigs.stableFast3D
);
export const generateStablePointAware3D = stabilityApiFactory(
  apiConfigs.stablePointAware3D
);

// Function to poll for async results
export const getAsyncResult = async (
  generationId: string
): Promise<Buffer | { status: string }> => {
  try {
    const response = await stabilityApi.get(`/v2beta/results/${generationId}`, {
      responseType: "arraybuffer",
    });

    if (response.status === 200) {
      return response.data; // Image buffer
    }
    // This case should ideally not be hit if 202 is handled by the catch block
    return { status: "processing" };
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response) {
      if (error.response.status === 202) {
        return { status: "processing" };
      }
    }
    await handleStabilityError(error, "GetAsyncResult");
    throw error; // Re-throw after logging
  }
};
