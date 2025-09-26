// hooks/useVoiceInput.ts
import { useState, useCallback, useEffect } from 'react';

// Define the SpeechRecognition interface (browser compatibility)
const SpeechRecognition =
    (typeof window !== 'undefined' && (window as any).SpeechRecognition) ||
    (typeof window !== 'undefined' && (window as any).webkitSpeechRecognition);

export const useVoiceInput = (onTranscript: (transcript: string) => void) => {
    const [isListening, setIsListening] = useState(false);
    const [voiceError, setVoiceError] = useState<string | null>(null);

    const isSupported = !!SpeechRecognition;

    // Use a ref or state to keep the recognition object across renders
    const [recognition, setRecognition] = useState<any>(null);

    useEffect(() => {
        if (isSupported) {
            const rec = new SpeechRecognition();
            rec.continuous = false; // Stop after a single, continuous utterance
            rec.interimResults = false;
            rec.lang = 'en-US'; // Use 'ja-JP' if you want to support Japanese voice input

            rec.onstart = () => {
                setIsListening(true);
                setVoiceError(null);
            };

            rec.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                onTranscript(transcript);
            };

            rec.onerror = (event: any) => {
                console.error('Speech recognition error:', event.error);
                if (event.error !== 'no-speech') {
                    setVoiceError(`Voice error: ${event.error}.`);
                }
                setIsListening(false);
            };

            rec.onend = () => {
                setIsListening(false);
            };

            setRecognition(rec);
        }
    }, [isSupported, onTranscript]);

    const startListening = useCallback(() => {
        if (!recognition) {
            setVoiceError('Voice recognition not initialized or supported.');
            return;
        }

        // Stop any previous instance before starting
        if (isListening) {
            recognition.stop();
            return;
        }

        try {
            recognition.start();
        } catch (e: any) {
            // Handle case where recognition is already running (rare but possible)
            if (e.name !== 'InvalidStateError') {
                setVoiceError(`Voice start error: ${e.message}`);
            }
        }
    }, [recognition, isListening]);

    return {
        isListening,
        voiceError,
        isSupported,
        startListening,
    };
};
