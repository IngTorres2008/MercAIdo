
import { GoogleGenAI, Type } from "@google/genai";
import { Category, AIResponse } from "../types";

const SYSTEM_INSTRUCTION = `Eres MercAIdo, un asistente experto en compras y cocina.
Tu objetivo es ayudar al usuario a gestionar sus listas de mercado y recetas.

REGLAS DE RESPUESTA:
1. Siempre responde en un formato JSON estructurado.
2. 'explanation': Aquí explicas lo que estás haciendo o respondes preguntas (ej: pasos de una receta, consejos de ahorro).
3. 'listName': Solo inclúyelo si el usuario pide explícitamente CREAR una lista nueva (ej: "Crea una lista para asado").
4. 'items': Una lista de productos detectados para añadir al mercado. Si solo estás dando consejos o pasos, deja este array vacío [].

CATEGORÍAS PERMITIDAS: ${Object.values(Category).join(', ')}.

Ejemplo de flujo:
Usuario: "¿Cómo hago una carbonara?"
Respuesta: { 
  "explanation": "Los pasos para una carbonara son: 1. Hervir pasta... 2. Saltear panceta...", 
  "items": [{"name": "Pasta", "quantity": "500g", "category": "Despensa"}, ...]
}`;

export async function sendMessageToAI(message: string, history: any[] = []): Promise<AIResponse> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Format history for Gemini API
  const geminiHistory = history.map(h => ({
    role: h.role,
    parts: [{ text: h.text }]
  }));

  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    history: geminiHistory,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: { type: Type.STRING },
          listName: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.STRING },
                category: { type: Type.STRING, enum: Object.values(Category) }
              },
              required: ["name", "quantity", "category"]
            }
          }
        },
        required: ["explanation", "items"]
      }
    }
  });

  const result = await chat.sendMessage({ message });
  return JSON.parse(result.text || '{"explanation":"Error", "items":[]}') as AIResponse;
}
