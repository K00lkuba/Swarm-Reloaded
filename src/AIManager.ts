import { GoogleGenerativeAI } from "@google/generative-ai";

export async function testGemini() {
    try {
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
        if (!apiKey) throw new Error("Missing VITE_GEMINI_API_KEY in .env");

        const genAI = new GoogleGenerativeAI(apiKey);

        // Use Gemini 3.0 High
        const model = genAI.getGenerativeModel({
            model: "gemini-3.0-high",
        });

        const result = await model.generateContent(
            "Generate a random name for a pixelated space enemy:"
        );

        console.log("AI Response:", result.response.text());
        return result.response.text();
    } catch (error) {
        console.error("Error using Gemini:", error);
        return "Error";
    }
}
