import { GoogleGenAI } from "@google/genai";
import { secureConfig } from './secureConfig';

// DON'T DELETE THIS COMMENT
// Follow these instructions when using this blueprint:
// - Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
//   - do not change this unless explicitly requested by the user

// This API key is from Gemini Developer API Key, not vertex AI API Key
// API key is now encrypted for enhanced security
function getSecureAI(): GoogleGenAI {
  if (!secureConfig.isConfigured()) {
    throw new Error('Gemini API key not configured');
  }
  
  const decryptedApiKey = secureConfig.getDecryptedApiKey();
  console.log(`Using encrypted Gemini API key: ${secureConfig.getMaskedKey()}`);
  return new GoogleGenAI({ apiKey: decryptedApiKey });
}

export interface SentimentAnalysis {
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
}

export interface PriorityAnalysis {
  priority: 'urgent' | 'high' | 'normal' | 'low';
  confidence: number;
  reasons: string[];
}

export interface ExtractedInfo {
  contactDetails?: {
    phone?: string;
    altEmail?: string;
    company?: string;
  };
  requirements?: string[];
  sentimentIndicators?: string[];
  urgencyKeywords?: string[];
}

export interface AIResponse {
  subject: string;
  content: string;
  confidence: number;
  tone: string;
}

export async function analyzeSentiment(emailBody: string): Promise<SentimentAnalysis> {
  try {
    const systemPrompt = `You are a sentiment analysis expert for customer support emails. 
Analyze the sentiment of the text and provide a sentiment classification with confidence.
Respond with JSON in this format: 
{'sentiment': 'positive' | 'neutral' | 'negative', 'confidence': number (0-1)}`;

    const ai = getSecureAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            sentiment: { type: "string", enum: ["positive", "neutral", "negative"] },
            confidence: { type: "number" },
          },
          required: ["sentiment", "confidence"],
        },
      },
      contents: `Analyze the sentiment of this customer support email:\n\n${emailBody}`,
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        sentiment: result.sentiment || 'neutral',
        confidence: Math.max(0, Math.min(1, result.confidence || 0)),
      };
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Failed to analyze sentiment:", error);
    return { sentiment: 'neutral', confidence: 0.5 };
  }
}

export async function analyzePriority(emailBody: string, subject: string): Promise<PriorityAnalysis> {
  try {
    const systemPrompt = `You are a priority analysis expert for customer support emails. 
Analyze emails and classify their urgency based on keywords, context, and tone. 
Look for words like 'urgent', 'critical', 'immediately', 'down', 'broken', 'emergency', etc. 
Respond with JSON in this format: 
{ 'priority': 'urgent' | 'high' | 'normal' | 'low', 'confidence': number (0-1), 'reasons': string[] }`;

    const ai = getSecureAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            priority: { type: "string", enum: ["urgent", "high", "normal", "low"] },
            confidence: { type: "number" },
            reasons: { type: "array", items: { type: "string" } },
          },
          required: ["priority", "confidence", "reasons"],
        },
      },
      contents: `Subject: ${subject}\n\nBody: ${emailBody}`,
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        priority: result.priority || 'normal',
        confidence: Math.max(0, Math.min(1, result.confidence || 0)),
        reasons: result.reasons || [],
      };
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Failed to analyze priority:", error);
    return { priority: 'normal', confidence: 0.5, reasons: [] };
  }
}

export async function extractInformation(emailBody: string, sender: string): Promise<ExtractedInfo> {
  try {
    const systemPrompt = `You are an information extraction expert. 
Extract key information from customer support emails including contact details, requirements, sentiment indicators, and urgency keywords. 
Respond with JSON in this format: 
{ 'contactDetails': { 'phone'?: string, 'altEmail'?: string, 'company'?: string }, 'requirements': string[], 'sentimentIndicators': string[], 'urgencyKeywords': string[] }`;

    const ai = getSecureAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            contactDetails: {
              type: "object",
              properties: {
                phone: { type: "string" },
                altEmail: { type: "string" },
                company: { type: "string" },
              },
            },
            requirements: { type: "array", items: { type: "string" } },
            sentimentIndicators: { type: "array", items: { type: "string" } },
            urgencyKeywords: { type: "array", items: { type: "string" } },
          },
          required: ["contactDetails", "requirements", "sentimentIndicators", "urgencyKeywords"],
        },
      },
      contents: `From: ${sender}\n\nEmail content: ${emailBody}`,
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        contactDetails: result.contactDetails || {},
        requirements: result.requirements || [],
        sentimentIndicators: result.sentimentIndicators || [],
        urgencyKeywords: result.urgencyKeywords || [],
      };
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Failed to extract information:", error);
    return {};
  }
}

export async function generateResponse(
  emailBody: string,
  subject: string,
  sender: string,
  sentiment: string,
  priority: string,
  extractedInfo: ExtractedInfo
): Promise<AIResponse> {
  try {
    const contextPrompt = `
Generate a professional, empathetic customer support response to this email:

From: ${sender}
Subject: ${subject}
Priority: ${priority}
Sentiment: ${sentiment}
Extracted Info: ${JSON.stringify(extractedInfo)}

Email Body:
${emailBody}

Requirements:
- Maintain a professional and friendly tone
- Be context-aware and reference specific details from the email
- If the customer is frustrated (negative sentiment), acknowledge their frustration empathetically
- For urgent issues, emphasize immediate action and provide escalation information
- Include relevant next steps or solutions
- Use proper email formatting with subject line
- Keep response concise but comprehensive

Respond with JSON in this format: { 'subject': string, 'content': string, 'confidence': number (0-1), 'tone': string }
    `;

    const ai = getSecureAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "You are a professional customer support AI assistant. Generate empathetic, context-aware responses to customer emails.",
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            subject: { type: "string" },
            content: { type: "string" },
            confidence: { type: "number" },
            tone: { type: "string" },
          },
          required: ["subject", "content", "confidence", "tone"],
        },
      },
      contents: contextPrompt,
    });

    const rawJson = response.text;
    if (rawJson) {
      const result = JSON.parse(rawJson);
      return {
        subject: result.subject || `Re: ${subject}`,
        content: result.content || "Thank you for contacting us. We'll get back to you soon.",
        confidence: Math.max(0, Math.min(1, result.confidence || 0)),
        tone: result.tone || "professional",
      };
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Failed to generate response:", error);
    return {
      subject: `Re: ${subject}`,
      content: "Thank you for contacting us. We have received your message and will respond as soon as possible.",
      confidence: 0.5,
      tone: "professional",
    };
  }
}
