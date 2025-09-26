// lib/api.ts
import { WeatherData, AssistantResponse, SYSTEM_PROMPT, OPENWEATHER_BASE_URL } from './constants';

const OPENWEATHER_API_KEY = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY;

// ---------------------------
// 1. WEATHER API FETCHING
// ---------------------------
export async function fetchWeather(city: string): Promise<WeatherData> {
    if (!OPENWEATHER_API_KEY) throw new Error('OpenWeatherMap API key is not set.');

    const url = `${OPENWEATHER_BASE_URL}?q=${city}&appid=${OPENWEATHER_API_KEY}&units=metric`;
    const response = await fetch(url);
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Weather API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return {
        city: data.name,
        temp: data.main.temp,
        feelsLike: data.main.feels_like,
        condition: data.weather[0].main,
        description: data.weather[0].description,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
    };
}

// ---------------------------
// 2. GEMINI API FETCHING (Updated)
// ---------------------------

/**
 * Constructs the contextual prompt containing weather data and user query.
 */
function buildGeminiPrompt(query: string, weather: WeatherData): string {
    // Note: SYSTEM_PROMPT is now passed separately to the server route config.
    return `
Weather Context:
City: ${weather.city}
Temperature: ${weather.temp}°C (Feels like ${weather.feelsLike}°C)
Conditions: ${weather.condition} (${weather.description})
Humidity: ${weather.humidity}%
Wind Speed: ${weather.windSpeed} m/s

User Question:
${query}
    `;
}

/**
 * Calls local proxy for Gemini, sending the full prompt and system instruction.
 */
export async function fetchGeminiResponse(query: string, weather: WeatherData): Promise<AssistantResponse> {
    const promptText = buildGeminiPrompt(query, weather);

    // Sending the prompt text AND the SYSTEM_PROMPT to the proxy
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            promptText: promptText, 
            systemInstruction: SYSTEM_PROMPT 
        }),
    });

    if (!response.ok) {
        // Read detailed error from the local proxy response
        const errData = await response.json();
        // Throw the specific error message provided by the proxy (which contains the 403 or other API error)
        throw new Error(errData.error || 'Local API Error');
    }

    // The data now includes both 'text' and 'sources' from the proxy route
    const data: { text: string; sources: { uri: string; title: string }[] } = await response.json();
    
    return { 
        text: data.text, 
        sources: data.sources || [] 
    }; 
}
