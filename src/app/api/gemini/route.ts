import { NextRequest, NextResponse } from 'next/server';

// Key is read from the private GEMINI_API_KEY in .env.local
const GEMINI_API_KEY = process.env.GEMINI_API_KEY; 

// FIX: Using URL query parameter method for authentication.
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_API_KEY}`;

export async function POST(req: NextRequest) {
    if (!GEMINI_API_KEY) {
        return NextResponse.json(
            { error: 'Server-side Gemini API key not configured.' },
            { status: 500 }
        );
    }

    try {
        const { promptText, systemInstruction } = await req.json();

        // 💡 CRITICAL FINAL PAYLOAD FIX: Wrap systemInstruction value in a Content object.
        const payload = {
            // 1. Conversation content (Correct)
            contents: [{ parts: [{ text: promptText }] }], 
            
            // 2. System Instruction (Wrapped in Content object as required by API)
            systemInstruction: {
                role: "system", // The role must be "system"
                parts: [{ text: systemInstruction }] // The instruction string is here
            },
            
            // 3. Tools (Correct at root level)
            tools: [{ googleSearch: {} }], 
        };

        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('External Gemini API Error:', response.status, errorText);
            
            let errorMessage = `Gemini API Error: ${response.status}`;
            let errorDetails = errorText;

            try {
                const errorJson = JSON.parse(errorText);
                errorMessage = errorJson.error?.message || errorMessage;
                errorDetails = JSON.stringify(errorJson.error) || errorDetails;
            } catch (e) {
                // Not JSON, use raw text
            }

            return NextResponse.json(
                { error: errorMessage, details: errorDetails },
                { status: response.status }
            );
        }

        const result = await response.json();
        const candidate = result.candidates?.[0];

        if (candidate && candidate.content?.parts?.[0]?.text) {
            const text = candidate.content.parts[0].text;
            let sources = [];
            
            const groundingMetadata = candidate.groundingMetadata;
            if (groundingMetadata && groundingMetadata.groundingAttributions) {
                sources = groundingMetadata.groundingAttributions.map((attr: any) => ({
                    uri: attr.web?.uri || '',
                    title: attr.web?.title || 'External Source',
                }));
            }
            return NextResponse.json({ text, sources });
        }

        return NextResponse.json(
            { error: 'Could not parse response from Gemini API.' },
            { status: 500 }
        );

    } catch (err) {
        console.error('Proxy Route Error:', err);
        return NextResponse.json(
            { error: 'Internal server error during Gemini call.' },
            { status: 500 }
        );
    }
}
