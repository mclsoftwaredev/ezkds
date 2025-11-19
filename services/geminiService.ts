
import { GoogleGenAI, Modality } from "@google/genai";
import { Order } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Audio Context Management
let audioContext: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;

/**
 * Analyze the orders and return a text summary
 */
export const analyzeKitchenLoad = async (orders: Order[]): Promise<string> => {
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
 * Convert text to speech using Gemini TTS and play it
 */
export const speakKitchenSummary = async (text: string): Promise<void> => {
  try {
    // 1. Stop any existing audio
    stopSpeaking();

    // 2. Initialize AudioContext if needed (must be after user gesture)
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    // 3. Call Gemini TTS
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // Professional/Urgent voice
          },
        },
      },
    });

    // 4. Decode and Play
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
        throw new Error("No audio data received");
    }

    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      audioContext,
      24000,
      1
    );

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    
    activeSource = source;
    source.start();

    return new Promise((resolve) => {
      source.onended = () => {
        activeSource = null;
        resolve();
      };
    });

  } catch (error) {
    console.error("TTS Failed:", error);
  }
};

export const stopSpeaking = () => {
  if (activeSource) {
    try {
        activeSource.stop();
    } catch (e) {
        // Ignore if already stopped
    }
    activeSource = null;
  }
};

// --- Audio Helper Functions ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
