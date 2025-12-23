const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const passport = require('./config/passport');
const authRoutes = require('./routes/authRoutes');
const { createTranscribeStream, getGeminiResponse, textToSpeech } = require('./services/AiService');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(passport.initialize());

app.use('/auth', authRoutes);
const submissionRoutes = require('./routes/submissionRoutes');
app.use('/api/submissions', submissionRoutes);

const roadmapRoutes = require('./routes/roadmapRoutes');
app.use('/api/roadmap', roadmapRoutes);

// Legacy endpoint for direct submit if used previously, redirecting to new structure
app.post('/api/submit', (req, res) => {
    // Redirect logic or just reuse controller - let's just 307 to api/submissions or handle here
    // For simplicity, let's keep the client logic pointing to /api/submit handled by the new controller 
    // passing the request to common handler or just alias it.
    // Actually, let's just make /api/submit route to the same controller method or redirect.
    res.redirect(307, '/api/submissions');
});

app.get('/', (req, res) => {
    res.send('Agent Interview Server Running');
});

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for dev
        methods: ["GET", "POST"]
    }
});

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    let recognizeStream = null;

    socket.on('start-audio', () => {
        console.log('Starting audio stream processing');
        recognizeStream = createTranscribeStream(async (transcription) => {
            console.log('Transcribed:', transcription);

            // 1. Get Code Context (passed from client or stored in session - simplifying by asking client for it or assuming last sent)
            // For this implementation, we'll ask the client to send code context with the audio or separately.
            // Ideally, the client emits 'code-update' and we store it in a map `userCode[socket.id]`.
            // Let's assume the client sends the current code in a separate event or we just use a placeholder if missing.
            const currentCode = socket.codeContext || "// No code available";

            // 2. Get AI Response
            const aiResponseText = await getGeminiResponse(currentCode, []); // Chat history could be managed here
            console.log('AI Response:', aiResponseText);

            // 3. Synthesize Speech
            const audioBuffer = await textToSpeech(aiResponseText);

            // 4. Send back to client
            socket.emit('audio-response', { audio: audioBuffer, text: aiResponseText });
        });
    });

    socket.on('audio-stream', (data) => {
        if (recognizeStream) {
            recognizeStream.write(data);
        }
    });

    socket.on('end-audio', () => {
        if (recognizeStream) {
            recognizeStream.end();
            recognizeStream = null;
        }
    });

    socket.on('update-code', (code) => {
        socket.codeContext = code;
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        if (recognizeStream) {
            recognizeStream.end();
        }
    });
});

server.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
