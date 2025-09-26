// lib/constants.ts

/**
 * Interface for the structured weather data required by the AI.
 */
export interface WeatherData {
  city: string;
  temp: number;
  feelsLike: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
}

/**
 * Interface for the complete AI response, including text and grounding sources.
 */
export interface AssistantResponse {
  text: string;
  sources: { uri: string; title: string }[];
}

/**
 * The core instruction set for the Gemini model.
 */
export const SYSTEM_PROMPT = `You are an intelligent weather-based lifestyle assistant for users in Japan. Given the current weather data and the user’s question, provide useful and friendly suggestions in natural English. Your response should cover multiple areas whenever relevant, including:
1. Weather-related warnings or precautions (e.g., rain, typhoons, heatwaves).
2. Travel or outing recommendations.
3. Fashion advice based on the temperature and conditions.
4. Food suggestions suitable for the weather.
5. Any additional tips that may help the user.

Keep the response concise, practical, and easy to understand. Start your response with a friendly greeting and a brief summary of the weather.`;

/**
 * API Endpoints
 */
export const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
export const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent';
