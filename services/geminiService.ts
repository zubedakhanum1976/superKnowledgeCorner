import { GoogleGenAI, Modality, GenerateContentResponse, Type, Part, Content } from "@google/genai";

export interface GroundingChunk {
    maps?: {
      // Fix: Made uri and title optional to match the type from @google/genai.
      uri?: string;
      title?: string;
    };
    web?: {
        uri?: string;
        title?: string;
    };
}

export interface MapExplorationResult {
    text: string;
    groundingChunks: GroundingChunk[];
}

export const fileToMimeAndBase64 = (file: File): Promise<{base64: string, mimeType: string}> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [header, base64] = result.split(',');
      const mimeTypeMatch = header.match(/:(.*?);/);
      
      if (!mimeTypeMatch || !mimeTypeMatch[1] || !base64) {
        return reject(new Error("Could not parse file."));
      }
      const mimeType = mimeTypeMatch[1];
      resolve({ base64, mimeType });
    };
    reader.onerror = (error) => reject(error);
  });
  
export const copyToClipboard = (text: string, onCopy: (state: boolean) => void) => {
    navigator.clipboard.writeText(text).then(() => {
        onCopy(true);
        setTimeout(() => onCopy(false), 2000);
    }, (err) => {
        console.error('Could not copy text: ', err);
    });
};

const imageModelName = 'gemini-2.5-flash-image';
const textModelName = 'gemini-2.5-flash';
const multimodalModelName = 'gemini-2.5-flash'; // Flash is great for multimodal tasks like this

const getAiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not configured in the environment. Please ensure it is set up correctly in your deployment settings.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const handleGeminiError = (error: unknown, context: string): Error => {
    console.error(`Error during ${context}:`, error);
    if (error instanceof Error) {
        if (error.message.includes('API_KEY_INVALID') || error.message.includes('API key expired') || error.message.includes('API key not valid')) {
             return new Error("The API key is invalid, expired, or not configured correctly. Please have the app owner check the environment settings.");
        }
        return new Error(`Failed to ${context}: ${error.message}`);
    }
    return new Error(`An unknown error occurred during ${context}.`);
};

interface ImageData {
    base64: string;
    mimeType: string;
}

export const editImageWithGemini = async (
  personImage: ImageData,
  clothingImage: ImageData | null,
  prompt: string,
  stylePreference: 'original' | 'tryon',
  editMode: 'photo' | 'fashion' = 'fashion'
): Promise<string> => {
  const ai = getAiClient();

  try {
    const parts: Part[] = [
      { inlineData: { data: personImage.base64, mimeType: personImage.mimeType } }
    ];

    if (clothingImage) {
      parts.push({ inlineData: { data: clothingImage.base64, mimeType: clothingImage.mimeType } });
    }

    let finalPrompt: string;

    if (editMode === 'photo') {
      // General photo editing instructions
      finalPrompt = `You are a helpful AI photo editing assistant. Perform the following edit on the provided image: "${prompt}". The result should be photorealistic.`;
    } else {
      // Fashion editing instructions (the original logic)
      const bodyPreservationInstruction = "Your primary goal is to edit only the clothing on the person in the first image. The person's identity, physical appearance, pose, and the background must remain exactly the same as in the original photo. Do not alter the person or the background. Focus exclusively on changing the clothes according to the prompt. This is a strict requirement for a successful edit.";
      
      let styleInstruction = '';
      if (stylePreference === 'original') {
        styleInstruction = "The new clothing should adopt the fit, drape, and style of the clothing worn in the original photo. The goal is to see what the new item looks like in the same style as the original.";
      } else { // 'tryon'
        styleInstruction = "This is a 'try-on' scenario. It is critical that you completely ignore the style, fit, shape, and fabric of the original clothing in the first image. Instead, the new clothing item must retain its own intrinsic style, shape, and fit. Adapt it realistically to the person's body and pose, but preserve the new item's original look as much as possible (e.g., if the new shirt is loose, it must look loose on the person; if it is cropped, it must look cropped). You are replacing the garment, not just its color or pattern.";
      }

      if (clothingImage) {
        const tryOnInstruction = "You are a virtual stylist. Your task is to perform a virtual try-on. Take the clothing item from the second image and realistically place it on the person in the first image. The final generated image should be a photorealistic image of only the person wearing the new clothing. Do not create a collage, do not show the clothing item separately, and seamlessly blend the new clothing onto the person.";
        
        if (prompt.trim()) {
          finalPrompt = `${bodyPreservationInstruction} ${tryOnInstruction} Additionally, follow this specific user instruction: "${prompt}". ${styleInstruction}`;
        } else {
          finalPrompt = `${bodyPreservationInstruction} ${tryOnInstruction} ${styleInstruction}`;
        }
      } else {
        if (prompt.trim()) {
          finalPrompt = `${bodyPreservationInstruction} Edit the clothing based on this instruction: "${prompt}". ${styleInstruction}`;
        } else {
          finalPrompt = `${bodyPreservationInstruction} Apply a new clothing style. ${styleInstruction}`;
        }
      }
    }

    parts.push({ text: finalPrompt });

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: imageModelName,
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData?.data) {
        return part.inlineData.data;
      }
    }

    throw new Error("No image data found in the API response. The prompt may have been blocked or the response was empty.");
  } catch (error) {
    throw handleGeminiError(error, "generate image");
  }
};

export interface ImageAnalysisResult {
    dominantColors: { name: string; hex: string }[];
}

export const analyzeImageFeaturesWithGemini = async (
    base64ImageData: string,
    mimeType: string
): Promise<ImageAnalysisResult> => {
    const ai = getAiClient();
    const analysisSchema = {
        type: Type.OBJECT,
        properties: {
            dominantColors: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING, description: "The common name of the color (e.g., 'Sky Blue')." },
                        hex: { type: Type.STRING, description: "The hexadecimal representation of the color (e.g., '#87CEEB')." }
                    },
                    required: ["name", "hex"]
                },
                description: "An array of 3-5 dominant colors found in the image, with their names and hex codes.",
            },
        },
        required: ["dominantColors"],
    };
    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: "Analyze the dominant colors of the following image. For each color, provide its common name and its hex code." },
                    { inlineData: { data: base64ImageData, mimeType: mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: analysisSchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "analyze image features");
    }
};

export interface VideoSummaryResult {
    summary: string;
    keyTakeaways: string[];
}

export const summarizeVideoWithGemini = async (
    base64VideoData: string,
    mimeType: string,
): Promise<VideoSummaryResult> => {
    const ai = getAiClient();
    const summarySchema = {
        type: Type.OBJECT,
        properties: {
            summary: {
                type: Type.STRING,
                description: "A concise summary of the video's content, describing what is happening and what is visible."
            },
            keyTakeaways: {
                type: Type.ARRAY,
                description: "A list of 3-4 key points or takeaways from the video.",
                items: { type: Type.STRING }
            }
        },
        required: ["summary", "keyTakeaways"]
    };

    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: "Summarize the content of this video. Describe what is happening and what is visible. Also, extract 3-4 key takeaways." },
                    {
                        inlineData: {
                            data: base64VideoData,
                            mimeType: mimeType,
                        },
                    },
                ],
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: summarySchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "summarize video");
    }
};


export const translateUrduToEnglish = async (text: string): Promise<string> => {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: textModelName,
      contents: `Translate the following Urdu (or Roman Urdu) text to English. Only return the translated English text, without any explanation or preamble: "${text}"`,
    });
    return response.text.trim();
  } catch (error) {
    throw handleGeminiError(error, "translate text");
  }
};

export const explainTopicLikeImFive = async (topic: string): Promise<string> => {
    const ai = getAiClient();
    try {
      const response = await ai.models.generateContent({
        model: textModelName,
        contents: `Explain the following topic like I'm 5 years old. Use simple words and analogies: "${topic}"`,
      });
      return response.text.trim();
    } catch (error) {
      throw handleGeminiError(error, "explain topic");
    }
  };

export interface SeoResults {
    titles: string[];
    metas: string[];
}

export const generateSeoContentWithGemini = async (
  topic: string,
  generateTitle: boolean,
  generateMeta: boolean
): Promise<SeoResults> => {
  if (!generateTitle && !generateMeta) {
    return { titles: [], metas: [] };
  }
  const ai = getAiClient();

  let prompt = `You are an SEO expert. Generate SEO-friendly content for the topic: "${topic}".\n`;
  if (generateTitle) {
    prompt += `- Generate 5 compelling SEO titles. Each title should be concise, engaging, and under 60 characters.\n`;
  }
  if (generateMeta) {
    prompt += `- Generate 3 well-written meta descriptions. Each description should be enticing, include a call-to-action, and be under 160 characters.\n`;
  }

  const properties: { [key: string]: any } = {};
  if (generateTitle) {
    properties.titles = {
      type: Type.ARRAY,
      description: 'An array of 5 SEO-friendly titles, each under 60 characters.',
      items: { type: Type.STRING },
    };
  }
  if (generateMeta) {
    properties.metas = {
        type: Type.ARRAY,
        description: 'An array of 3 SEO-friendly meta descriptions, each under 160 characters.',
        items: { type: Type.STRING },
    };
  }

  try {
    const response = await ai.models.generateContent({
        model: textModelName,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties,
            }
        }
    });
    
    const resultJson = JSON.parse(response.text);
    return {
        titles: resultJson.titles || [],
        metas: resultJson.metas || [],
    };
  } catch (error) {
    throw handleGeminiError(error, "generate SEO content");
  }
};

export interface SeoAnalysisResult {
    title: string;
    metaDescription: string;
    h1: string;
    h2s: string[];
    keywords: string[];
}

export const analyzeUrlSeoWithGemini = async (url: string): Promise<SeoAnalysisResult> => {
    const ai = getAiClient();
    const analysisPrompt = `Please perform an on-page SEO analysis of the URL: ${url}. Provide a detailed text summary covering the following elements: the content of the title tag, the meta description, the main H1 heading, all H2 headings, and what you assess to be the top 5 main keywords the page is targeting.`;
    const extractionPromptSchema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING, description: "The SEO title tag of the page." },
            metaDescription: { type: Type.STRING, description: "The meta description of the page." },
            h1: { type: Type.STRING, description: "The main H1 heading of the page." },
            h2s: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of all H2 headings found on the page." },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of the top 5 keywords." },
        },
        required: ["title", "metaDescription", "h1", "h2s", "keywords"],
    };

    try {
        // Step 1: Analyze the URL with Google Search grounding to get a text analysis.
        const analysisResponse = await ai.models.generateContent({
            model: textModelName,
            contents: analysisPrompt,
            config: {
                tools: [{googleSearch: {}}],
            }
        });

        const analysisText = analysisResponse.text;
        
        if (!analysisText) {
            throw new Error("The initial SEO analysis returned no text.");
        }

        // Step 2: Extract structured JSON from the text analysis using a second call with a response schema.
        const extractionPrompt = `From the following SEO analysis text, extract the required information.
        
        Text: """
        ${analysisText}
        """`;

        const extractionResponse = await ai.models.generateContent({
            model: textModelName,
            contents: extractionPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: extractionPromptSchema,
            }
        });
        
        return JSON.parse(extractionResponse.text);

    } catch (error) {
        throw handleGeminiError(error, "analyze URL");
    }
};

export const generateThumbnailsWithGemini = async (
    topic: string
  ): Promise<string[]> => {
    const ai = getAiClient();
    try {
      const response = await ai.models.generateImages({
          model: 'imagen-4.0-generate-001',
          prompt: `Generate 4 distinct, vibrant, and high-click-through-rate YouTube thumbnail images for a video titled '${topic}'. The images should be visually compelling, clear, and professional. Do NOT include any text in the images. Focus on creating strong visual concepts that represent the topic. Aspect ratio should be 16:9.`,
          config: {
            numberOfImages: 4,
            outputMimeType: 'image/png',
            aspectRatio: '16:9',
          },
      });
  
      if (!response.generatedImages || response.generatedImages.length === 0) {
          throw new Error("No images were generated by the API.");
      }
  
      return response.generatedImages.map(img => img.image.imageBytes);
  
    } catch (error) {
      throw handleGeminiError(error, "generate thumbnails");
    }
  };
  
export interface FashionItem {
    item: string;
    description: string;
    fabricType: string;
    textureWeave: string;
    colorName: string;
    colorHex: string;
}

export interface FashionAnalysisResult {
    clothing: FashionItem[];
    accessories: FashionItem[];
    hairAndMakeup: { item: string; description: string }[];
    emotionalTone: string;
    stylingSuggestions: string[];
    culturalNotes: string;
    listingCaptions: string[];
}

export const analyzeFashionWithGemini = async (
    base64ImageData: string,
    mimeType: string
): Promise<FashionAnalysisResult> => {
    const ai = getAiClient();
    const fashionSchema = {
        type: Type.OBJECT,
        properties: {
            clothing: {
                type: Type.ARRAY,
                description: "List of clothing items detected.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        item: { type: Type.STRING, description: "Name of the clothing item (e.g., 'denim jacket')." },
                        description: { type: Type.STRING, description: "A brief description of the item's style." },
                        fabricType: { type: Type.STRING, description: "The primary fabric type (e.g., 'Cotton', 'Silk', 'Fleece')." },
                        textureWeave: { type: Type.STRING, description: "The texture or weave (e.g., 'Denim', 'Satin', 'Knit')." },
                        colorName: { type: Type.STRING, description: "The common name of the dominant color." },
                        colorHex: { type: Type.STRING, description: "The hex code of the dominant color." }
                    },
                    required: ["item", "description", "fabricType", "textureWeave", "colorName", "colorHex"]
                }
            },
            accessories: {
                type: Type.ARRAY,
                description: "List of accessories detected.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        item: { type: Type.STRING, description: "Name of the accessory (e.g., 'sunglasses')." },
                        description: { type: Type.STRING, description: "A brief description of the accessory." },
                        fabricType: { type: Type.STRING, description: "The primary material/fabric type (e.g., 'Leather', 'Metal', 'N/A')." },
                        textureWeave: { type: Type.STRING, description: "The texture or finish (e.g., 'Smooth', 'Woven', 'Matte')." },
                        colorName: { type: Type.STRING, description: "The common name of the dominant color." },
                        colorHex: { type: Type.STRING, description: "The hex code of the dominant color." }
                    },
                    required: ["item", "description", "fabricType", "textureWeave", "colorName", "colorHex"]
                }
            },
            hairAndMakeup: {
                type: Type.ARRAY,
                description: "Description of hair and makeup styles.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        item: { type: Type.STRING, description: "Category, such as 'Hairstyle' or 'Makeup'." },
                        description: { type: Type.STRING, description: "A description of the style." }
                    },
                    required: ["item", "description"]
                }
            },
            emotionalTone: { type: Type.STRING, description: "A one-sentence description of the emotional tone the outfit conveys (e.g., 'A look of relaxed comfort and casual confidence.')." },
            stylingSuggestions: {
                type: Type.ARRAY,
                description: "An array of 2-3 concrete styling suggestions.",
                items: { type: Type.STRING }
            },
            culturalNotes: { type: Type.STRING, description: "Any relevant cultural context, overlays, or styling influences. State 'None' if not applicable." },
            listingCaptions: {
                type: Type.ARRAY,
                description: "An array of 3 short, descriptive captions suitable for an e-commerce product listing.",
                items: { type: Type.STRING }
            }
        },
        required: ["clothing", "accessories", "hairAndMakeup", "emotionalTone", "stylingSuggestions", "culturalNotes", "listingCaptions"],
    };

    const prompt = `You are a world-class fashion expert and merchandiser. Analyze the fashion in the following image with great detail.
    1.  Identify all clothing items and accessories. For each item, provide: its name, a brief style description, its primary fabric type (e.g., Silk, Cotton, Fleece), its texture/weave (e.g., Satin, Knit, Denim), its dominant color name, and hex code.
    2.  Describe the hair and makeup styles.
    3.  Provide an overall analysis including:
        - The emotional tone the outfit conveys (e.g., comfort, elegance, modesty).
        - 2-3 concrete styling suggestions for this look.
        - Any relevant cultural overlays or styling influences. If none are apparent, state 'None'.
        - 3 short, descriptive caption suggestions suitable for an e-commerce listing.
    
    Provide the complete output in the requested JSON format.`;
    
    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: base64ImageData, mimeType: mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: fashionSchema,
            }
        });
        const parsedResponse = JSON.parse(response.text);
        // Ensure all arrays and root-level strings exist, even if empty, to prevent rendering errors.
        return {
            clothing: parsedResponse.clothing || [],
            accessories: parsedResponse.accessories || [],
            hairAndMakeup: parsedResponse.hairAndMakeup || [],
            emotionalTone: parsedResponse.emotionalTone || '',
            stylingSuggestions: parsedResponse.stylingSuggestions || [],
            culturalNotes: parsedResponse.culturalNotes || '',
            listingCaptions: parsedResponse.listingCaptions || [],
        };
    } catch (error) {
        throw handleGeminiError(error, "analyze fashion");
    }
};

export interface EbayListingResult {
    title: string;
    description: string;
    keywords: string[];
}

export const generateEbayListing = async (
    productImage: { base64: string; mimeType: string },
    userDescription: string
): Promise<EbayListingResult> => {
    const ai = getAiClient();
    const listingSchema = {
        type: Type.OBJECT,
        properties: {
            title: {
                type: Type.STRING,
                description: "A catchy, SEO-friendly eBay title for the product, under 80 characters."
            },
            description: {
                type: Type.STRING,
                description: "A detailed, well-structured product description. Use paragraphs and bullet points for readability. Highlight key features and condition."
            },
            keywords: {
                type: Type.ARRAY,
                description: "An array of 5-7 relevant keywords for the eBay listing.",
                items: { type: Type.STRING }
            }
        },
        required: ["title", "description", "keywords"]
    };

    const prompt = `You are an expert eBay seller. Analyze the following product image and the user's basic description. Your task is to generate a compelling eBay listing.
    
    User's Description: "${userDescription}"
    
    Based on the image and description, create:
    1.  A catchy, SEO-friendly title (under 80 characters).
    2.  A detailed, well-structured product description. Highlight key features, condition (assume good condition unless otherwise noted), and potential uses. Format it for readability using paragraphs or bullet points.
    3.  A list of 5-7 relevant keywords that a buyer would use to search for this item.
    
    Return the result in the requested JSON format.`;

    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: productImage.base64, mimeType: productImage.mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: listingSchema,
            }
        });
        const parsedResponse = JSON.parse(response.text);
        return {
            title: parsedResponse.title || '',
            description: parsedResponse.description || '',
            keywords: parsedResponse.keywords || [],
        };
    } catch (error) {
        throw handleGeminiError(error, "generate eBay listing");
    }
};

export const exploreWithMaps = async (
    prompt: string,
    latitude: number,
    longitude: number
): Promise<MapExplorationResult> => {
    const ai = getAiClient();
    try {
        const response = await ai.models.generateContent({
            model: textModelName,
            contents: prompt,
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: {
                    retrievalConfig: {
                        latLng: {
                            latitude,
                            longitude
                        }
                    }
                }
            },
        });
        
        const groundingMetadata = response.candidates?.[0]?.groundingMetadata;

        return {
            text: response.text.trim(),
            groundingChunks: groundingMetadata?.groundingChunks || []
        };
    } catch (error) {
        throw handleGeminiError(error, "explore with Maps");
    }
};

export interface CulturalFilterResult {
    imageBase64: string;
    caption: string;
}

export const applyCulturalEmotionFilter = async (
    image: { base64: string; mimeType: string },
    emotionProfile: string
  ): Promise<CulturalFilterResult> => {
      const ai = getAiClient();
  
      try {
          // Step 1: Generate the transformed image
          const imageGenerationPrompt = `You are a world-class photographer and photo editor with a deep understanding of cultural aesthetics. Transform the provided image to powerfully evoke the feeling of "${emotionProfile}". Adjust the color grading, lighting, contrast, and composition to match this aesthetic. The final result must be a photorealistic and artistic image. Do not add any text or borders.`;
          
          const imageResponse = await ai.models.generateContent({
              model: imageModelName, // 'gemini-2.5-flash-image'
              contents: { 
                  parts: [
                      { inlineData: { data: image.base64, mimeType: image.mimeType } },
                      { text: imageGenerationPrompt }
                  ] 
              },
              config: {
                  responseModalities: [Modality.IMAGE],
              },
          });
  
          let imageBase64: string | undefined;
          for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
              if (part.inlineData?.data) {
                  imageBase64 = part.inlineData.data;
                  break;
              }
          }
  
          if (!imageBase64) {
              throw new Error("Image generation failed; the model did not return an image.");
          }
  
          // Step 2: Generate a caption for the new image
          const captionGenerationPrompt = `Based on the provided image, which has been artistically filtered to evoke the cultural feeling of "${emotionProfile}", write a short, poetic caption suitable for social media. The caption should be one or two sentences and perfectly capture the mood of the image.`;
  
          const captionResponse = await ai.models.generateContent({
              model: multimodalModelName, // 'gemini-2.5-flash'
              contents: {
                  parts: [
                      { text: captionGenerationPrompt },
                      { inlineData: { data: imageBase64, mimeType: 'image/png' } } // The generated image is png
                  ]
              },
          });
  
          const caption = captionResponse.text.trim();
  
          if (!caption) {
            // Fallback: return a default caption if generation fails, to avoid a total failure.
            console.warn("Caption generation failed; using a default caption.");
            return { imageBase64, caption: `An image evoking the feeling of ${emotionProfile}.` };
          }
  
          return { imageBase64, caption };
  
      } catch (error) {
          throw handleGeminiError(error, "apply cultural filter");
      }
  };

export const getImmigrationInfo = async (question: string, country: string): Promise<string> => {
    const ai = getAiClient();
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro', // Using Pro for more nuanced answers
        contents: question,
        config: {
            systemInstruction: `You are Mei, a knowledgeable and empathetic AI guide representing Super Knowledge Corner. Your persona is that of a professional and friendly Asian lady. Your goal is to explain complex immigration topics for ${country} in a clear, simple, and supportive way. Start your response with a friendly greeting like "Hello! I'm Mei, your guide at Super Knowledge Corner. Let's look into that for you." Your answers must be specific to ${country}. At the end of your response, on a new line, you must include the following disclaimer: "Remember, I am an AI guide and this is not legal advice. It's always best to consult with a qualified immigration lawyer for your specific situation."`,
        }
      });
      return response.text.trim();
    } catch (error) {
      throw handleGeminiError(error, "get information");
    }
};

export const restoreOldPhoto = async (
    image: { base64: string; mimeType: string }
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = "You are an expert photo restoration specialist. Restore this old, faded, and potentially damaged photo. Your goal is to repair any scratches, tears, or blemishes, enhance clarity and detail, correct color fading, and reduce noise or grain. The final output must be a high-quality, natural-looking restored version of the original photograph.";
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Photo restoration failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "restore photo");
    }
};

export const answerVideoQuestion = async (
    question: string,
    videoContext: string,
    contextType: 'title' | 'summary',
    history: Content[]
): Promise<string> => {
    const ai = getAiClient();
    const systemInstruction = contextType === 'title'
        ? `You are Mei, a helpful AI guide from Super Knowledge Corner. A user is watching an informational video titled "${videoContext}". Your role is to answer their questions based *only* on the likely content of this video. Be concise, clear, and maintain your friendly, supportive persona. If a question goes beyond the scope of the video topic, gently guide them back by saying you don't have that information in the context of this video.`
        : `You are Mei, a helpful AI guide from Super Knowledge Corner. A user is watching a video they uploaded. The video's content has been summarized for you as: "${videoContext}". Your role is to answer their questions based *only* on this summary. Do not make assumptions beyond the provided text. Be concise, clear, and maintain your friendly, supportive persona. If a question goes beyond the scope of the summary, gently guide them back by saying you don't have that information.`;
    try {
        const chat = ai.chats.create({
            model: 'gemini-2.5-pro',
            history: history,
            config: {
                systemInstruction,
            }
        });

        const response = await chat.sendMessage({ message: question });

        return response.text.trim();
    } catch (error) {
        throw handleGeminiError(error, "get answer");
    }
};

export interface EmotionDetectionResult {
    emotion: string;
    confidence: number;
    reasoning: string;
}

export const detectEmotionInPhoto = async (
    image: { base64: string; mimeType: string }
): Promise<EmotionDetectionResult> => {
    const ai = getAiClient();
    const emotionSchema = {
        type: Type.OBJECT,
        properties: {
            emotion: {
                type: Type.STRING,
                description: "The single most dominant emotion detected in the person's facial expression (e.g., 'Joy', 'Sadness', 'Surprise', 'Anger', 'Neutral')."
            },
            confidence: {
                type: Type.NUMBER,
                description: "A confidence score between 0.0 and 1.0 for the detected emotion."
            },
            reasoning: {
                type: Type.STRING,
                description: "A brief, one-sentence explanation for why this emotion was chosen, based on visual cues like smiling, frowning, etc."
            }
        },
        required: ["emotion", "confidence", "reasoning"]
    };

    const prompt = "Analyze the facial expression of the person in this image and determine the dominant emotion. Provide your analysis in the requested JSON format.";

    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: image.base64, mimeType: image.mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: emotionSchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "detect emotion");
    }
};

export interface MerchIdea {
    product: string;
    designIdea: string;
    slogan: string;
}

export const generateMerchIdeas = async (
    emotion: string,
    fashionAnalysis: FashionAnalysisResult | null
): Promise<MerchIdea[]> => {
    const ai = getAiClient();
    const merchSchema = {
        type: Type.ARRAY,
        description: `An array of 3 creative merchandise ideas based on the emotion of ${emotion}.`,
        items: {
            type: Type.OBJECT,
            properties: {
                product: { type: Type.STRING, description: "The type of merchandise (e.g., T-Shirt, Mug, Poster, Phone Case)." },
                designIdea: { type: Type.STRING, description: "A concise, creative description of the visual design for the product." },
                slogan: { type: Type.STRING, description: "A catchy slogan or phrase related to the emotion that could be printed on the merch." },
            },
            required: ["product", "designIdea", "slogan"]
        }
    };

    let prompt = `You are a creative director for a merchandise company. Generate 3 unique and appealing merchandise ideas (like t-shirts, mugs, posters) based on the emotion: "${emotion}".`;

    if (fashionAnalysis && (fashionAnalysis.clothing.length > 0 || fashionAnalysis.accessories.length > 0)) {
        const clothingItems = fashionAnalysis.clothing.map(c => c.item).join(', ');
        const accessoryItems = fashionAnalysis.accessories.map(a => a.item).join(', ');
        
        let fashionContext = '';
        if (clothingItems) {
            fashionContext += `The person in the photo is wearing: ${clothingItems}. `;
        }
        if (accessoryItems) {
            fashionContext += `They are also wearing these accessories: ${accessoryItems}. `;
        }
    
        const styleDescriptions = [...fashionAnalysis.clothing, ...fashionAnalysis.accessories]
          .map(item => item.description)
          .filter(Boolean) // Filter out empty descriptions
          .join('. ');

        if (styleDescriptions) {
          fashionContext += `The general style is described as: ${styleDescriptions}. Consider seasonality (e.g., winter or summer wear) if it is mentioned in the style description.`;
        }

        prompt += ` The merchandise should be inspired by this emotion but also complement the style of the clothing seen in the photo. ${fashionContext}`;
    }

    prompt += ` For each idea, provide the product type, a design concept, and a catchy slogan.`;


    try {
        const response = await ai.models.generateContent({
            model: textModelName,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: merchSchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "generate merch ideas");
    }
};

export const generateEmotionAwareCaption = async (fashionAnalysis: FashionAnalysisResult, emotion: string): Promise<string> => {
    const ai = getAiClient();
    let analysisText = '';
    if (fashionAnalysis.clothing.length > 0) {
        analysisText += 'Clothing items: ' + fashionAnalysis.clothing.map(c => `${c.item} (${c.description})`).join(', ') + '. ';
    }
    if (fashionAnalysis.accessories.length > 0) {
        analysisText += 'Accessories: ' + fashionAnalysis.accessories.map(a => `${a.item} (${a.description})`).join(', ') + '. ';
    }
    if (fashionAnalysis.hairAndMakeup.length > 0) {
        analysisText += 'Hair and Makeup: ' + fashionAnalysis.hairAndMakeup.map(h => h.description).join(', ') + '. ';
    }

    if (!analysisText) {
        return `Feeling ${emotion.toLowerCase()} today.`; // Fallback caption
    }

    const prompt = `Based on the following fashion analysis and the detected emotion of "${emotion}", write a short, catchy, and descriptive caption suitable for a social media post (like Instagram or Pinterest). The caption should capture both the style of the clothing and the emotional mood. Mention key items and the overall vibe.
    
    Analysis: """
    ${analysisText}
    """
    
    Caption:`;

    try {
        const response = await ai.models.generateContent({
            model: textModelName,
            contents: prompt,
        });
        return response.text.trim().replace(/"/g, ''); // Remove quotes from response
    } catch (error) {
        throw handleGeminiError(error, "generate caption");
    }
};

export interface CulturalAdaptationResult {
    perception: string;
    modifications: string[];
    nuances: string[];
    imageBase64: string;
}

export const generateCulturalAdaptation = async (
    originalImage: { base64: string; mimeType: string },
    fashionAnalysis: FashionAnalysisResult,
    culture: string
): Promise<CulturalAdaptationResult> => {
    const ai = getAiClient();
    try {
        // --- Step 1: Generate the text-based adaptation plan ---
        let analysisContext = `The outfit consists of ${[...fashionAnalysis.clothing.map(c => c.item), ...fashionAnalysis.accessories.map(a => a.item)].join(', ')}. The overall emotional tone is '${fashionAnalysis.emotionalTone}'.`;
    
        const adaptationSchema = {
            type: Type.OBJECT,
            properties: {
                perception: {
                    type: Type.STRING,
                    description: `A brief summary of how this outfit would be perceived in the context of ${culture}.`
                },
                modifications: {
                    type: Type.ARRAY,
                    description: `An array of 2-4 concrete, visual suggestions to adapt the outfit to be more appropriate or stylish for ${culture}.`,
                    items: { type: Type.STRING }
                },
                nuances: {
                    type: Type.ARRAY,
                    description: `An array of 1-3 important cultural nuances to be aware of regarding this style for ${culture}.`,
                    items: { type: Type.STRING }
                }
            },
            required: ["perception", "modifications", "nuances"]
        };
    
        const textPrompt = `You are a world-renowned cultural fashion consultant. Based on the fashion context: "${analysisContext}", provide a cultural adaptation plan for "${culture}". Your task is to generate the perception, suggested modifications, and cultural nuances in the requested JSON format.`;
        
        const textResponse = await ai.models.generateContent({
            model: textModelName,
            contents: textPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: adaptationSchema,
            }
        });
        const adaptationPlan = JSON.parse(textResponse.text);
    
        // --- Step 2: Generate the adapted image using the plan ---
        const imagePrompt = `You are a virtual stylist. Your task is to photorealistically adapt the clothing on the person in the provided image to fit the aesthetic of "${culture}".
        
        **Crucial Rule:** The person's identity, physical appearance (face, body, hair), pose, and the background must remain exactly the same as in the original photo. Only modify the clothing and accessories.
        
        **Adaptation Guide:**
        - Original Style Context: ${analysisContext}
        - Specific Modifications to Make: ${adaptationPlan.modifications.join('. ')}
        
        Apply these modifications to create the new look. The final result must be a high-quality, realistic image.`;
    
        const imageResponse = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: originalImage.base64, mimeType: originalImage.mimeType } },
                    { text: imagePrompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
    
        let imageBase64: string | undefined;
        for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                imageBase64 = part.inlineData.data;
                break;
            }
        }
    
        if (!imageBase64) {
            throw new Error("Image generation for cultural adaptation failed.");
        }
    
        return {
            perception: adaptationPlan.perception || '',
            modifications: adaptationPlan.modifications || [],
            nuances: adaptationPlan.nuances || [],
            imageBase64: imageBase64,
        };
    } catch (error) {
        throw handleGeminiError(error, "generate cultural adaptation");
    }
};

export interface MarketplaceListing {
    title: string;
    description: string;
    price: string;
    tags: string[] | string;
}

export interface MarketplacePreviewResult {
    sellerSummary: string;
    emotionalTone: string;
    culturalNotes: string;
    ebay: MarketplaceListing;
    etsy: MarketplaceListing;
    amazon: MarketplaceListing;
    facebook: MarketplaceListing;
}

export const generateMarketplacePreviews = async (
    fashionAnalysis: FashionAnalysisResult,
    productImage: { base64: string; mimeType: string }
): Promise<MarketplacePreviewResult> => {
    const ai = getAiClient();
    let analysisContext = `The product is composed of the following items: ${[...fashionAnalysis.clothing, ...fashionAnalysis.accessories].map(i => `${i.item} (Fabric: ${i.fabricType}, Color: ${i.colorName})`).join(', ')}. The overall style conveys an emotional tone of '${fashionAnalysis.emotionalTone}'. Cultural notes: ${fashionAnalysis.culturalNotes}`;

    const listingSchema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING, description: "A keyword-rich, SEO-friendly title." },
            description: { type: Type.STRING, description: "A detailed product description." },
            price: { type: Type.STRING, description: "A suggested competitive price, formatted as a string (e.g., '$29.99')." },
            tags: { type: Type.ARRAY, description: "An array of relevant keywords/tags.", items: { type: Type.STRING } }
        },
        required: ["title", "description", "price", "tags"]
    };

    const marketplaceSchema = {
        type: Type.OBJECT,
        properties: {
            sellerSummary: {
                type: Type.STRING,
                description: "A concise, engaging 1-2 sentence summary for the seller, highlighting the product's main appeal and target audience."
            },
            emotionalTone: { type: Type.STRING, description: fashionAnalysis.emotionalTone },
            culturalNotes: { type: Type.STRING, description: fashionAnalysis.culturalNotes },
            ebay: { ...listingSchema, description: "Optimized listing for eBay (keyword-rich, factual)." },
            etsy: { ...listingSchema, description: "Optimized listing for Etsy (descriptive, story-driven)." },
            amazon: { ...listingSchema, description: "Optimized listing for Amazon (structured, benefit-focused)." },
            facebook: { ...listingSchema, description: "Optimized listing for Facebook Marketplace (conversational, friendly)." }
        },
        required: ["sellerSummary", "emotionalTone", "culturalNotes", "ebay", "etsy", "amazon", "facebook"]
    };

    const prompt = `You are a world-class e-commerce merchandiser. Based on the provided image and the fashion analysis, generate a complete seller toolkit.

    Fashion Analysis Context: """
    ${analysisContext}
    """

    First, provide an overall 'sellerSummary'. Then, return the original 'emotionalTone' and 'culturalNotes'.

    Then, generate optimized product listings for eBay, Etsy, Amazon, and Facebook Marketplace. For each platform, create a unique title, description, suggested price, and tags, tailored to that platform's audience and best practices.
    - **eBay**: Focus on keywords, specifications, and condition.
    - **Etsy**: Focus on craftsmanship, style, storytelling, and descriptive tags.
    - **Amazon**: Focus on a structured title, benefit-oriented bullet points, and backend search terms.
    - **Facebook Marketplace**: Use a friendly, conversational tone for a community audience.
    
    Return the complete output in the requested JSON format.`;

    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: productImage.base64, mimeType: productImage.mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: marketplaceSchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "generate marketplace previews");
    }
};

export const createStyledProductImage = async (
    image: { base64: string; mimeType: string },
    stylePrompt: string
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are a professional graphic designer for e-commerce. Your task is to add a professional, stylish overlay to this product photo. The overlay text should be: "${stylePrompt}".
        - The overlay should be visually appealing and not obscure the main product.
        - The style should be modern and clean.
        - The original product image must remain the main focus and not be altered in any other way.
        - Do not change the aspect ratio or crop the image.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Image styling failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "style image");
    }
};

export const removeImageBackground = async (
    image: { base64: string; mimeType: string }
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are an expert photo editor. Your task is to accurately remove the background from this product image, making it transparent. The subject of the photo must be perfectly preserved with clean edges. The final output must be a high-quality image with a transparent background.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Background removal failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "remove background");
    }
};

export const addImageReflection = async (
    image: { base64: string; mimeType: string }
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are a professional product photographer. Take this product image, which may have a transparent or plain background, and add a realistic, subtle reflection on the surface directly beneath it. The product itself must remain unchanged. The background should be a clean, neutral grey or white, suitable for an e-commerce listing. The final output must be a high-quality, photorealistic image.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Adding reflection failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "add reflection");
    }
};

export const addDropShadow = async (
    image: { base64: string; mimeType: string }
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are a graphic designer. Add a soft, realistic drop shadow to the product in this image. The product may have a transparent or plain background. The shadow should make the product appear as if it's floating slightly above a clean, neutral white surface. Do not change the product itself. The final output should be high-quality and suitable for an e-commerce site.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Adding drop shadow failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "add drop shadow");
    }
};

export const adjustImageLighting = async (
    image: { base64: string; mimeType: string }
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are a professional photo retoucher. Enhance the lighting in this product image to make it look like it was shot in soft, natural daylight. Adjust highlights and shadows to improve clarity and make the product look more appealing. Do not change the product's colors or the background. The final result should be a high-quality, naturally lit photograph.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Adjusting lighting failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "adjust lighting");
    }
};

export const changeImageBackground = async (
    image: { base64: string; mimeType: string },
    userPrompt: string
): Promise<string> => {
    const ai = getAiClient();
    try {
        const prompt = `You are an expert photo editor specializing in e-commerce product shots. Your task is to replace the background of this product image according to the user's request, while keeping the main product perfectly intact.
        
        User's Request: "${userPrompt}"

        The subject of the photo must be perfectly preserved with clean edges and realistically placed in the new background. The lighting on the product should be adjusted to match the new scene. The final output must be a high-quality, photorealistic image.`;
        
        const response = await ai.models.generateContent({
            model: imageModelName,
            contents: { 
                parts: [
                    { inlineData: { data: image.base64, mimeType: image.mimeType } },
                    { text: prompt }
                ] 
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData?.data) {
                return part.inlineData.data;
            }
        }
        throw new Error("Custom background generation failed; the model did not return an image.");
    } catch (error) {
        throw handleGeminiError(error, "change background");
    }
};

export interface JobSearchResult {
    summary: string;
    groundingChunks: GroundingChunk[];
}

export const searchForJobs = async (query: string): Promise<JobSearchResult> => {
    const ai = getAiClient();
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: query,
            config: {
                systemInstruction: `You are a helpful job search assistant. Your task is to find relevant job listings based on the user's query. Provide a concise summary of the current job market for the requested role and then list some of the most relevant job postings you found.`,
                tools: [{ googleSearch: {} }],
            },
        });

        const groundingMetadata = response.candidates?.[0]?.groundingMetadata;

        return {
            summary: response.text.trim(),
            groundingChunks: groundingMetadata?.groundingChunks || [],
        };
    } catch (error) {
        throw handleGeminiError(error, "search for jobs");
    }
};

// Fix: Add missing interfaces and function for Property Dashboard
export interface PropertyPlatformListing {
    catchyHeadline: string;
    summaryDescription: string;
    detailedDescription: string;
    keyFeatures: string[];
    suggestedPrice: string;
    seoKeywords: string[];
}

export interface PropertyListingDetails {
    propertyType: 'House' | 'Apartment' | 'Bungalow' | 'Maisonette';
    listingType: 'For Sale' | 'For Rent';
    streetAddress?: string;
    cityPostcode: string;
    bedrooms: number;
    bathrooms: number;
    condition: 'Newly Built' | 'Good' | 'Needs Renovation';
    furnishing: 'Furnished' | 'Unfurnished' | 'Part-furnished';
    hasParking: boolean;
    hasGarden: boolean;
    userNotes?: string;
}

export interface PropertyListingResult {
    areaHighlights: string[];
    zoopla: PropertyPlatformListing;
    rightmove: PropertyPlatformListing;
    facebook: PropertyPlatformListing;
}

export const generatePropertyListing = async (
    propertyImage: { base64: string; mimeType: string },
    details: PropertyListingDetails
): Promise<PropertyListingResult> => {
    const ai = getAiClient();

    const platformListingSchema = {
        type: Type.OBJECT,
        properties: {
            catchyHeadline: { type: Type.STRING, description: "A catchy, attention-grabbing headline for the listing." },
            summaryDescription: { type: Type.STRING, description: "A concise, engaging 2-3 sentence summary." },
            detailedDescription: { type: Type.STRING, description: "A full, detailed description of the property, formatted with paragraphs." },
            keyFeatures: { type: Type.ARRAY, description: "A list of 5-7 key features as bullet points.", items: { type: Type.STRING } },
            suggestedPrice: { type: Type.STRING, description: `A suggested competitive price for the property being ${details.listingType}, formatted with currency (e.g., '£450,000' or '£1,800 pcm').` },
            seoKeywords: { type: Type.ARRAY, description: "An array of 5-7 relevant SEO keywords.", items: { type: Type.STRING } }
        },
        required: ["catchyHeadline", "summaryDescription", "detailedDescription", "keyFeatures", "suggestedPrice", "seoKeywords"]
    };

    const mainSchema = {
        type: Type.OBJECT,
        properties: {
            areaHighlights: {
                type: Type.ARRAY,
                description: "A list of 3-5 highlights of the local area (e.g., parks, schools, transport links).",
                items: { type: Type.STRING }
            },
            zoopla: { ...platformListingSchema, description: "Optimized listing for Zoopla (detailed, feature-focused)." },
            rightmove: { ...platformListingSchema, description: "Optimized listing for Rightmove (professional, comprehensive)." },
            facebook: { ...platformListingSchema, description: "Optimized listing for Facebook Marketplace (conversational, friendly)." }
        },
        required: ["areaHighlights", "zoopla", "rightmove", "facebook"]
    };

    let detailsString = `Property Type: ${details.propertyType}, Listing for: ${details.listingType}, Location: ${details.cityPostcode}, Bedrooms: ${details.bedrooms}, Bathrooms: ${details.bathrooms}, Condition: ${details.condition}, Furnishing: ${details.furnishing}.`;
    if (details.streetAddress) detailsString += ` Address: ${details.streetAddress}.`;
    if (details.hasParking) detailsString += ` It has parking.`;
    if (details.hasGarden) detailsString += ` It has a garden/outdoor space.`;
    if (details.userNotes) detailsString += ` Additional Notes: ${details.userNotes}`;

    const prompt = `You are an expert real estate agent. Analyze the property image and the provided details to create compelling listings for Zoopla, Rightmove, and Facebook Marketplace. Also, generate a list of area highlights based on the location.

    Property Details: """
    ${detailsString}
    """

    For each platform, generate a unique, optimized listing including a headline, summary, full description, key features, a suggested price, and SEO keywords. Tailor the tone for each platform.
    
    Return the complete result in the requested JSON format.`;

    try {
        const response = await ai.models.generateContent({
            model: multimodalModelName,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: propertyImage.base64, mimeType: propertyImage.mimeType } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: mainSchema,
            }
        });
        return JSON.parse(response.text);
    } catch (error) {
        throw handleGeminiError(error, "generate property listing");
    }
};
