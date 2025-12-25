
import { GoogleGenAI } from "@google/genai";
import { Order } from '../types';

// Initialize AI only if API key is available
const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

/**
 * Analyze the orders and return a text summary
 */
export const analyzeKitchenLoad = async (orders: Order[]): Promise<string> => {
  if (!ai) return "AI features unavailable. Set GEMINI_API_KEY in .env file.";
  if (orders.length === 0) return "Kitchen is clear.";

  // Minify the payload to save tokens
  const simplifiedData = orders.map(o => ({
    ticket: o.ticket_name,
    wait_mins: Math.floor((Date.now() - new Date(o.created_at).getTime()) / 60000),
    items: o.line_items.map(i => `${i.quantity}x ${i.name} ${i.modifiers?.map(m => `(${m.name})`).join('') || ''}`)
  }));

  const systemInstruction = `
    You are a robotic kitchen announcer.
    Your ONLY job is to read the summary of active orders.
    Do not use conversational filler words like "Okay team" or "Here is the summary".
    Do not provide advice.
    Just list the aggregated items and the oldest ticket time.
    Example output: "5 Burgers, 2 Fries. Oldest ticket 12 minutes."
    Keep it under 20 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: JSON.stringify(simplifiedData),
      config: {
        systemInstruction: systemInstruction,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return response.text || "No analysis available.";
  } catch (error) {
    console.error("Gemini Analysis Failed", error);
    return "System offline.";
  }
};

/**
 * Convert text to speech using browser's native Web Speech API
 */
export const speakKitchenSummary = async (text: string): Promise<void> => {
  try {
    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1; // Slightly faster for kitchen urgency
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);

    return new Promise((resolve) => {
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
    });
  } catch (error) {
    console.error("TTS Failed:", error);
  }
};

/**
 * Read a new order aloud using Web Speech API - reads FULL order
 */
export const speakNewOrder = (order: Order): void => {
  try {
    stopSpeaking();

    // Build announcement with ALL items
    let announcement = `New order ${order.ticket_name}. `;

    // Read each item
    order.line_items.forEach((item, index) => {
      announcement += `${item.quantity} ${item.name}`;

      // Add modifiers if any
      if (item.modifiers && item.modifiers.length > 0) {
        announcement += ` with ${item.modifiers.map(m => m.name).join(', ')}`;
      }

      // Add variation if any
      if (item.variation_name) {
        announcement += ` ${item.variation_name}`;
      }

      // Add separator between items
      if (index < order.line_items.length - 1) {
        announcement += ', ';
      }
    });

    const utterance = new SpeechSynthesisUtterance(announcement);
    utterance.rate = 1.1; // Clear pace for full order
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  } catch (error) {
    console.error("Order announcement failed:", error);
  }
};

export const stopSpeaking = () => {
  try {
    window.speechSynthesis.cancel();
  } catch (e) {
    // Ignore if not supported
  }
};
