"use client"

// pages/index.tsx (Now src/app/page.tsx)
import React, { useState, useCallback, useMemo } from 'react';
import { fetchWeather, fetchGeminiResponse } from '@/lib/api';
import { WeatherData, AssistantResponse } from '@/lib/constants';
import { useVoiceInput } from '@/hooks/useVoiceInput';

// Utility Icons (using simple text/emojis)
const LoadingSpinner = () => (
  <div className="flex justify-center items-center p-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
    <span className="ml-3 text-gray-600">Generating personalized advice...</span>
  </div>
);

const App: React.FC = () => {
  const [userQuery, setUserQuery] = useState<string>('');
  const [location, setLocation] = useState<string>('Tokyo');
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [aiResponse, setAiResponse] = useState<AssistantResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 💡 NEW STATE: Flag set only by the voice input to trigger submission.
  const [shouldAutoSubmit, setShouldAutoSubmit] = useState<boolean>(false);

  // Voice Input Hook Integration
  const handleTranscript = useCallback((transcript: string) => {
    setUserQuery(transcript);
    setShouldAutoSubmit(true); // <-- Set the flag after voice transcript is ready
  }, []);

  const { isListening, voiceError, isSupported, startListening } = useVoiceInput(handleTranscript);

  // --- Main Submission Logic ---
  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setAiResponse(null);

    if (!userQuery.trim() || !location.trim()) {
      setError('Please enter a question and a city.');
      return;
    }

    setLoading(true);

    try {
      // 1. Fetch Weather Data
      const weather = await fetchWeather(location);
      setWeatherData(weather);

      // 2. Fetch Gemini Response using Weather Context
      const response = await fetchGeminiResponse(userQuery, weather);
      setAiResponse(response);

    } catch (err: any) {
      console.error('Application Error:', err);
      // More specific error handling for "Failed to fetch" related to API keys
      if (err.message.includes('API key is not set')) {
        setError(err.message + ". Please ensure NEXT_PUBLIC_GEMINI_API_KEY is correctly set in your .env.local.");
      } else {
        setError(err.message || 'An unknown error occurred during processing.');
      }
    } finally {
      setLoading(false);
    }
  }, [userQuery, location]);

  // 💡 CORRECTED Effect to automatically submit after voice input is transcribed
  React.useEffect(() => {
    // Only auto-submit if the flag is explicitly set by the voice handler
    if (shouldAutoSubmit) {
      setShouldAutoSubmit(false); // Reset the flag immediately to prevent loop
      if (userQuery && !loading) {
        handleSubmit();
      }
    }
  }, [shouldAutoSubmit, userQuery, loading, handleSubmit]); // Dependencies changed

  // --- UI Utilities ---
  const weatherIcon = useMemo(() => {
    if (!weatherData) return '🌏';
    const condition = weatherData.condition.toLowerCase();
    if (condition.includes('clear')) return '☀️';
    if (condition.includes('cloud')) return '☁️';
    if (condition.includes('rain') || condition.includes('drizzle')) return '🌧️';
    if (condition.includes('thunder')) return '⛈️';
    if (condition.includes('snow')) return '🌨️';
    return '🌀';
  }, [weatherData]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-4 sm:p-8 font-sans">
      <header className="w-full max-w-3xl text-center mb-8">
        <h1 className="text-4xl font-extrabold text-indigo-700">
          <span className="text-indigo-400">Gemini</span> Lifestyle Assistant 🇯🇵
        </h1>
        <p className="text-gray-500 mt-1">Smart suggestions tailored to the weather in Japan.</p>
      </header>

      <main className="w-full text-black max-w-3xl bg-white shadow-2xl rounded-2xl p-6 md:p-8">

        {/* City Input */}
        <div className="mb-6 flex space-x-3 items-center">
          <label htmlFor="location" className="text-gray-700 font-medium">City:</label>
          <input
            id="location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
            placeholder="e.g., Kyoto, Osaka"
            required
            disabled={loading}
          />
        </div>

        {/* User Query Form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex space-x-3">
            <input
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder={isListening ? 'Listening...' : 'Ask your question (e.g., "What should I eat today?")...'}
              className={`flex-grow p-4 border border-gray-300 rounded-l-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 ${isListening ? 'bg-indigo-50 border-indigo-500' : ''}`}
              disabled={loading}
              required
            />

            {isSupported && (
              <button
                type="button"
                onClick={startListening}
                disabled={loading}
                className={`p-4 rounded-lg transition duration-150 ease-in-out shadow-md ${isListening
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-indigo-500 hover:bg-indigo-600 text-white'
                  } disabled:bg-gray-400`}
                title={isListening ? 'Stop Voice Input' : 'Start Voice Input'}
              >
                {/* Simple Mic Icon */}
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 8c1.1 0 2-.9 2-2V3a2 2 0 10-4 0v3c0 1.1.9 2 2 2zM10 18c3.31 0 6-2.69 6-6h-2c0 2.21-1.79 4-4 4s-4-1.79-4-4H4c0 3.31 2.69 6 6 6zM15 9H5a1 1 0 000 2h10a1 1 0 000-2z" />
                </svg>
              </button>
            )}

            <button
              type="submit"
              disabled={loading || !userQuery.trim() || !location.trim()} // 💡 Added input validation check
              className="px-6 rounded-r-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold shadow-md transition duration-150 disabled:bg-gray-400"
            >
              {loading ? 'Thinking...' : 'Go'}
            </button>
          </div>
        </form>

        {/* Error and Warnings Display */}
        {(error || voiceError) && (
          <div className="p-4 bg-red-100 border-l-4 border-red-500 text-red-800 rounded-md mb-4">
            <p className="font-medium">Error:</p>
            <p>{error || voiceError}</p>
            {/* Added instruction to check the network tab */}
            <p className="mt-1 text-sm font-light">
              If the error is "Failed to fetch", please check your browser's **Developer Console (Network tab)** for the exact API error code (e.g., 401 Unauthorized) and ensure your **API keys are active and correctly prefixed in .env.local** (NEXT_PUBLIC_).
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && <LoadingSpinner />}

        {/* Weather Data Display */}
        {weatherData && !loading && (
          <div className="bg-blue-50 p-4 rounded-xl mb-6 shadow-inner border border-blue-200">
            <h3 className="text-xl font-bold text-blue-700 flex items-center">
              <span className="mr-2 text-2xl">{weatherIcon}</span> Current Weather in {weatherData.city}
            </h3>
            <p className="text-3xl font-light mt-1 text-blue-900">
              {weatherData.temp}°C
            </p>
            <p className="text-gray-600">
              {weatherData.description} | Feels like {weatherData.feelsLike}°C | Humidity: {weatherData.humidity}%
            </p>
          </div>
        )}

        {/* AI Response Display */}
        {aiResponse && (
          <div className="mt-6 p-6 bg-green-50 rounded-2xl shadow-lg border border-green-200">
            <h3 className="text-2xl font-bold text-green-700 mb-4 border-b pb-2 border-green-300">
              Your Personalized Advice 💡
            </h3>
            <div className="prose max-w-none text-gray-700 leading-relaxed">
              {/* Using dangerouslySetInnerHTML to render markdown formatting from Gemini */}
              <div dangerouslySetInnerHTML={{ __html: aiResponse.text.replace(/\n/g, '<br/>') }} />
            </div>

            {aiResponse.sources.length > 0 && (
              <div className="mt-6 pt-4 border-t border-green-300 text-sm text-gray-500">
                <p className="font-medium mb-1">Sources for Grounding:</p>
                <ul className="list-disc list-inside space-y-1">
                  {aiResponse.sources.map((source, index) => (
                    <li key={index} className="truncate">
                      <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:text-green-800 hover:underline">
                        {source.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>
      <footer className="mt-8 text-center text-gray-400 text-sm w-full max-w-3xl">
        <p>Intelligent assistance powered by Google Gemini and OpenWeatherMap.</p>
      </footer>
    </div>
  );
};

export default App;
