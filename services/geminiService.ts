
// FIX: Import `Chat` type and `Content` for chat history.
import { GoogleGenAI, Content, Chat } from "@google/genai";


export const askGemini = async (history: { user: string; model: string }[], newMessage: string, instructions: string, apiKey: string): Promise<string> => {
    if (!apiKey) {
        return "Google API Key is not configured. Please add it in the Smart Assistant settings.";
    }

    // Sanitize API Key to remove non-ASCII characters that cause "non ISO-8859-1" error
    const cleanApiKey = apiKey.trim().replace(/[^\x00-\x7F]/g, "");
    
    if (!cleanApiKey) {
         return "The provided Google API Key is invalid (contains illegal characters).";
    }

    try {
        
        const ai = new GoogleGenAI({ apiKey: cleanApiKey });

        // FIX: Create a history in the format expected by the chat API.
        const contents: Content[] = history.flatMap(turn => {
            // FIX: The `turnParts` array was being inferred as containing only 'user' roles.
            // Explicitly typing it as `Content[]` allows both 'user' and 'model' roles.
            const turnParts: Content[] = [{ role: 'user', parts: [{ text: turn.user }] }];
            if (turn.model) {
                turnParts.push({ role: 'model', parts: [{ text: turn.model }] });
            }
            return turnParts;
        });

        // FIX: Use the chat API to handle conversations with history.
        const chat: Chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            history: contents,
            config: {
                systemInstruction: instructions
            }
        });
        
        const response = await chat.sendMessage({ message: newMessage });

        
        return response.text || "No response generated.";
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error instanceof Error) {
             if (error.message.toLowerCase().includes('api key not valid')) {
                return "The provided Google API Key is not valid. Please check and configure it correctly.";
             }
        }
        return "Sorry, an error occurred while connecting to Google Gemini. Please try again.";
    }
};