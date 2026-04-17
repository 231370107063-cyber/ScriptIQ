import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "" 
});

export interface OCRBlock {
  pageNumber?: number;
  text: string;
  translation: string;
  language: string;
  languageName: string;
  confidence: number;
  boundingBox: {
    ymin: number;
    xmin: number;
    ymax: number;
    xmax: number;
  };
}

export interface OCRResult {
  blocks: OCRBlock[];
  fullText: string;
  detectedLanguages: string[];
  totalPages: number;
}

export async function runOCR(base64Image: string, mimeType: string): Promise<OCRResult> {
  const model = "gemini-3-flash-preview";

  const prompt = `Perform OCR on this document. For every distinct text block or paragraph:
1. Extract the original text.
2. Detect the source language.
3. Translate the text accurately into English.
4. Calculate a confidence score between 0 and 1 for the OCR.
5. Provide the bounding box coordinates (ymin, xmin, ymax, xmax) in normalized units (0 to 1000).
6. If the document has multiple pages, specify the 'pageNumber' (1-indexed) for each block.

Return the results as a JSON object with a 'blocks' array, a 'fullText' string aggregating all translations, an array of 'detectedLanguages', and the 'totalPages' count.
Ensure high precision for foreign languages like Arabic, Chinese, Devanagari, or Cyrillic.`;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: base64Image
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          blocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                translation: { type: Type.STRING },
                language: { type: Type.STRING },
                languageName: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                boundingBox: {
                  type: Type.OBJECT,
                  properties: {
                    ymin: { type: Type.NUMBER },
                    xmin: { type: Type.NUMBER },
                    ymax: { type: Type.NUMBER },
                    xmax: { type: Type.NUMBER }
                  },
                  required: ["ymin", "xmin", "ymax", "xmax"]
                },
                pageNumber: { type: Type.NUMBER }
              },
              required: ["text", "translation", "language", "languageName", "confidence", "boundingBox"]
            }
          },
          fullText: { type: Type.STRING },
          detectedLanguages: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          totalPages: { type: Type.NUMBER }
        },
        required: ["blocks", "fullText", "detectedLanguages", "totalPages"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  
  return JSON.parse(text) as OCRResult;
}
