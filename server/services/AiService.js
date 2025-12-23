const { VertexAI } = require('@google-cloud/vertexai');
const googleTTS = require('@google-cloud/text-to-speech');
const speech = require('@google-cloud/speech');

let vertex_ai, ttsClient, speechClient;

try {
    // Initialize Vertex AI
    vertex_ai = new VertexAI({
        project: process.env.GOOGLE_CLOUD_PROJECT || 'mock-project',
        location: process.env.GOOGLE_CLOUD_LOCATION || 'us-central1'
    });

    // Initialize Text-to-Speech Client
    ttsClient = new googleTTS.TextToSpeechClient();

    // Initialize Speech-to-Text Client
    speechClient = new speech.SpeechClient();
} catch (error) {
    console.warn("Google Cloud AI services failed to initialize. Using mock responses.", error.message);
}

const model = 'gemini-2.5-flash-preview';

/**
 * Generates a response using Gemini 2.5 Flash
 * @param {string} currentCode - The code currently in the editor
 * @param {Array} chatHistory - Previous conversation history
 * @returns {Promise<string>} - The AI's text response
 */
async function getGeminiResponse(currentCode, chatHistory = []) {
    if (!vertex_ai) return "AI Service Unavailable (Mock Response): Great code structure!";
    try {
        const generativeModel = vertex_ai.preview.getGenerativeModel({
            model: model,
            generationConfig: {
                'maxOutputTokens': 2048,
                'temperature': 0.7,
                'topP': 0.8,
            },
            systemInstruction: {
                parts: [{ text: 'You are a strict but helpful technical interviewer. Analyze the code for bugs and ask the next logical question.' }]
            },
        });

        const chat = generativeModel.startChat({
            history: chatHistory,
        });

        const msg = `Here is my code:\n\`\`\`javascript\n${currentCode}\n\`\`\`\n`;
        const result = await chat.sendMessage(msg);
        const response = await result.response;
        const text = response.candidates[0].content.parts[0].text;

        return text;
    } catch (error) {
        console.error('Error querying Gemini:', error);
        // Return a fallback so the flow doesn't break entirely
        return "I'm having trouble analyzing your code right now. Could you explain what you're trying to do?";
    }
}

/**
 * Synthesizes speech using Chirp 3 (Studio Voice)
 * @param {string} text - Text to synthesize
 * @returns {Promise<Buffer>} - Audio buffer
 */
async function textToSpeech(text) {
    if (!ttsClient) return Buffer.from("");
    try {
        const request = {
            input: { text: text },
            voice: { languageCode: 'en-US', name: 'en-US-Studio-Q' }, // Using Studio-Q as a high quality placeholder for Chirp if specific ID varies
            audioConfig: { audioEncoding: 'MP3' },
        };

        const [response] = await ttsClient.synthesizeSpeech(request);
        return response.audioContent;
    } catch (error) {
        console.error('Error synthesizing speech:', error);
        throw new Error('Failed to synthesize speech');
    }
}

/**
 * Creates a Speech-to-Text stream
 * @param {function} onData - Callback for when text is transcribed
 * @returns {WritableStream} - The stream to write audio chunks to
 */
function createTranscribeStream(onData) {
    if (!speechClient) return null;
    const request = {
        config: {
            encoding: 'WEBM_OPUS', // Standard for browser MediaRecorder
            sampleRateHertz: 48000,
            languageCode: 'en-US',
        },
        interimResults: false,
    };

    const recognizeStream = speechClient
        .streamingRecognize(request)
        .on('error', (error) => {
            console.error('STT Stream Error:', error);
        })
        .on('data', (data) => {
            if (data.results[0] && data.results[0].alternatives[0]) {
                const transcription = data.results[0].alternatives[0].transcript;
                onData(transcription);
            }
        });

    return recognizeStream;
}

/**
 * Generates a learning roadmap based on weak topics
 * @param {string} weakTopics - Comma separated topics
 * @returns {Promise<Array>} - JSON object representing the roadmap
 */
async function generateRoadmap(weakTopics) {
    try {
        const generativeModel = vertex_ai.preview.getGenerativeModel({
            model: model,
            generationConfig: {
                'maxOutputTokens': 2048,
                'temperature': 0.7,
                'topP': 0.8,
            },
        });

        const msg = `Create a 4-week learning roadmap for a developer weak in: ${weakTopics}.
    Return a strictly valid JSON array (no markdown) where each object has:
    - "week": Number
    - "topic": String
    - "description": String
    - "searchQuery": String (for YouTube)
    `;

        const result = await generativeModel.generateContent(msg);
        const response = await result.response;
        const text = response.candidates[0].content.parts[0].text;

        // Clean up potential markdown code blocks
        const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(jsonString);
    } catch (error) {
        console.error('Error generating roadmap:', error);
        // Return dummy data if AI fails
        return [
            { week: 1, topic: 'Review Basics', description: 'AI generation failed. Please review foundational concepts.', searchQuery: 'computer science basics' }
        ];
    }
}

module.exports = {
    getGeminiResponse,
    textToSpeech,
    createTranscribeStream,
    generateRoadmap
};
