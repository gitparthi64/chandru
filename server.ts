import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

/**
 * Robust content generation wrapper that retries on transient errors (like 503 UNAVAILABLE or 429)
 * with exponential backoff, and falls back to gemini-3.1-flash-lite if the primary model fails.
 */
async function generateWithRetryAndFallback(params: any): Promise<any> {
  const maxRetries = 3;
  let delay = 1000;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Calling Gemini API (${params.model}), attempt ${attempt} of ${maxRetries}...`);
      return await ai.models.generateContent(params);
    } catch (err: any) {
      const errString = JSON.stringify(err) || "";
      const errMessage = err?.message || String(err);
      console.warn(`[Attempt ${attempt}/${maxRetries} failed for ${params.model}]:`, errMessage);
      
      const isTransient = errMessage.includes("503") || 
                          errMessage.includes("UNAVAILABLE") || 
                          errMessage.includes("429") || 
                          errMessage.includes("RESOURCE_EXHAUSTED") || 
                          errMessage.includes("temporary") || 
                          errMessage.includes("high demand") || 
                          errMessage.includes("overburdened") ||
                          errString.includes("503") ||
                          errString.includes("UNAVAILABLE") ||
                          errString.includes("429");
                          
      if (isTransient && attempt < maxRetries) {
        console.log(`Transient error detected. Backing off and retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 1.5;
        continue;
      }
      
      // If we are on the primary model, try falling back to gemini-3.1-flash-lite
      if (params.model === "gemini-3.5-flash") {
        console.warn(`Primary model gemini-3.5-flash failed or experienced high demand. Trying fallback model 'gemini-3.1-flash-lite'...`);
        try {
          const fallbackParams = {
            ...params,
            model: "gemini-3.1-flash-lite"
          };
          // Try with fallback model
          return await ai.models.generateContent(fallbackParams);
        } catch (fallbackErr: any) {
          console.error(`Fallback model 'gemini-3.1-flash-lite' also failed:`, fallbackErr);
          throw fallbackErr;
        }
      }
      
      throw err;
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON bodyParser with 50MB limit to handle base64 image uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API endpoint for proofreading
  app.post("/api/proofread", async (req, res) => {
    try {
      const { image, text, docType = "letter", focusArea = "general" } = req.body;

      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
        return res.status(500).json({
          error: "API Key Not Found",
          message: "Please configure your GEMINI_API_KEY in the Settings > Secrets panel of Google AI Studio."
        });
      }

      let contents: any[] = [];

      if (image) {
        // We received a base64 image
        // Match the pattern data:image/png;base64,xxxx
        const matches = image.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
        
        let mimeType = "image/png";
        let base64Data = image;

        if (matches && matches.length === 3) {
          mimeType = matches[1];
          base64Data = matches[2];
        }

        contents = [{
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data
              }
            },
            {
              text: `You are an expert document proofer, letter-writing assistant, and copyeditor. 
Analyze this uploaded document image (expected to be a ${docType}). 
Perform two critical tasks:
1. Extract the text verbatim from the image using high-quality OCR (handling headers, signatures, paragraphs, dates).
2. Deeply proofread the text to fix all spelling mistakes, grammatical errors, punctuation flaws, syntax issues, and stylistic problems.
3. Apply standard formal document and letter guidelines.

The focus area for proofreading is: ${focusArea}.

CRITICAL REQUIREMENT (MOBILE APK COMPATIBILITY):
- The application ONLY supports "Tamil" and "English".
- If the document is in Tamil, perform OCR and proofread using high-quality Tamil grammar & spelling guidelines (e.g., correcting la/lla/zha 'ல/ள/ழ', na/nna/nna 'ந/ன/ண', ra/rra 'ர/ற' errors, sandhi spelling errors, and formal Tamil presentation).
- If the document is in English, proofread it normally using English grammar/orthography rules.
- If the language of the document is NOT Tamil or English (such as French, Spanish, Hindi, Chinese, etc.), you MUST decline proofreading:
  a. Set "language" property to "Unsupported Language"
  b. Set "ocrText" to the raw text extracted (if any).
  c. Set "revisedText" to: "⚠️ UNSUPPORTED LANGUAGE DETECTED\n\nThis application only supports proofreading in English and Tamil (தமிழ்). General copyediting, spelling check, and layout compilation are locked for other languages in the mobile APK client.\n\nமன்னிக்கவும்! இந்த மொபைல் செயலி ஆங்கிலம் மற்றும் தமிழ் மொழிகளை மட்டுமே ஆதரிக்கிறது."
  d. Set "corrections" to an empty array []
  e. Set "readabilityScore" to 0
  f. Set "keyTakeaways" to ["Unsupported language detected.", "Please upload or capture a document in English or Tamil."]

Be extremely precise. Map spelling errors, missing letters, grammar slips, or style improvements, listing exactly what terms were wrong, how you changed them, and why (with friendly clear explanations). Provide your output in JSON format adhering to the schema.`
            }
          ]
        }];
      } else if (text) {
        // We received raw text input
        contents = [{
          parts: [
            {
              text: `You are an expert document proofer, letter-writing assistant, and copyeditor.
Analyze this raw text input representing a ${docType}.
Perform a deep proofreading check:
1. Verbatim extract the OCR/original text as provided.
2. Formulate a revised version of the text with perfect spelling, grammar, punctuation, readability, and appropriate letter etiquette.
3. The focus area for proofreading is: ${focusArea}.

CRITICAL REQUIREMENT (MOBILE APK COMPATIBILITY):
- The application ONLY supports "Tamil" and "English".
- If the text is in Tamil, proofread it using high-quality Tamil grammatical & spelling guidelines (e.g., correcting la/lla/zha 'ல/ள/ழ', na/nna/nna 'ந/ன/ண', ra/rra 'ர/ற' errors, sandhi spelling errors, and formal Tamil presentation).
- If the text is in English, proofread it normally using English grammar rules.
- If the language of the text is NOT Tamil or English (such as French, Spanish, Hindi, Chinese, etc.), you MUST decline proofreading:
  a. Set "language" property to "Unsupported Language"
  b. Set "ocrText" to the raw text provided.
  c. Set "revisedText" to: "⚠️ UNSUPPORTED LANGUAGE DETECTED\n\nThis application only supports proofreading in English and Tamil (தமிழ்). General copyediting, spelling check, and layout compilation are locked for other languages in the mobile APK client.\n\nமன்னிக்கவும்! இந்த மொபைல் செயலி ஆங்கிலம் மற்றும் தமிழ் மொழிகளை மட்டுமே ஆதரிக்கிறது."
  d. Set "corrections" to an empty array []
  e. Set "readabilityScore" to 0
  f. Set "keyTakeaways" to ["Unsupported language detected.", "Please edit your input text to be in English or Tamil."]

Map each spelling slip, grammatical bug, punctuation flaw, or structure suggestion precisely, listing the original term, correct term, category, and simple friendly explanations. Provide your output in JSON format adhering to the schema.

Raw text:
"""
${text}
"""`
            }
          ]
        }];
      } else {
        return res.status(400).json({ error: "Missing input data", message: "Please provide either an image or a text document to proofread." });
      }

      // Call Gemini 3.5 Flash (with automatic retries and fallback to gemini-3.1-flash-lite)
      const response = await generateWithRetryAndFallback({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ocrText: {
                type: Type.STRING,
                description: "Verbatim original text extracted from the document. For text input, this should be the original uncorrected text."
              },
              revisedText: {
                type: Type.STRING,
                description: "The revised, polished, professional letter with perfect spelling, grammar, punctuation, and flow. Preserve headings, salutations, structural components, and appropriate spacing."
              },
              corrections: {
                type: Type.ARRAY,
                description: "List of explicit corrections made to spelling, grammar, typing errors, and punctuation.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING, description: "The offending snippet, bad spelling, or word from original text." },
                    corrected: { type: Type.STRING, description: "The corrected, professional replacement." },
                    explanation: { type: Type.STRING, description: "The grammar or spelling rule applied, or why the change was made." },
                    type: { type: Type.STRING, description: "Issue type: 'spelling', 'grammar', 'punctuation', 'tone', 'structure'" }
                  },
                  required: ["original", "corrected", "explanation", "type"]
                }
              },
              readabilityScore: {
                type: Type.INTEGER,
                description: "A grade/polish score between 0 and 100 (e.g. 85 implies highly legible, professional)."
              },
              keyTakeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "2-3 short, helpful suggestions for letter composition or tone improvements."
              },
              language: {
                type: Type.STRING,
                description: "The language detected in the document."
              }
            },
            required: ["ocrText", "revisedText", "corrections", "readabilityScore", "keyTakeaways", "language"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from AI model.");
      }

      // Return the JSON response parsed back to client
      const results = JSON.parse(responseText.trim());
      res.json(results);

    } catch (error: any) {
      console.error("Proofreading API Error:", error);
      res.status(500).json({
        error: "Proofreading Failed",
        message: error.message || "An unexpected error occurred during document processing."
      });
    }
  });

  // Serve static files / Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app._router.get("*", (req: any, res: any) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
