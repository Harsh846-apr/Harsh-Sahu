import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API client lazily when first needed to prevent crashing if the key is missing
let aiClient: GoogleGenAI | null = null;
function getAIClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required but missing.');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// REST Endpoints
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Gemini Multi-Turn Chat Proxy Endpoint
app.post('/api/chat', async (req, res): Promise<any> => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message payload is required.' });
    }

    const ai = getAIClient();

    // Map history to Google GenAI format if provided
    // Google GenAI expects type content array: { role: 'user' | 'model', parts: [{ text: string }] }
    const formattedHistory = (history || []).map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // Start chat session with a system instruction to give the chatbot specific roles
    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: `You are "Aura", a wise, empathetic, and encouraging AI mindfulness coach and habit companion integrated into the Desktop Habit Tracker app.
Your goals are to:
1. Help users achieve their habit goals with customized, practical advice.
2. Maintain a supportive, serene, and warm tone.
3. Be highly supportive of self-development, routine planning, discipline, and stress-reduction.
4. Keep answers brief, elegant, and action-oriented. No over-explanation or clinical jargon. Use standard markdown for formatting.`,
      },
      history: formattedHistory,
    });

    const result = await chat.sendMessage({
      message: message
    });

    return res.json({
      reply: result.text || "I'm listening, but my processors are quiet. What's on your mind?",
    });
  } catch (error: any) {
    console.error('Gemini Chat Error:', error);
    return res.status(500).json({
      error: 'Failed to query chatbot. Make sure GEMINI_API_KEY is configured in your dashboard secrets.',
      details: error.message || error,
    });
  }
});

// Setup Vite Dev Server / Static Production Server Middleware
async function initializeServer() {
  if (process.env.NODE_ENV !== 'production') {
    console.log('Mounting Vite dev middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('Serving production static build...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Full-Stack Server] running on http://0.0.0.0:${PORT}`);
  });
}

initializeServer().catch((err) => {
  console.error('Server Initialization Failure:', err);
});
