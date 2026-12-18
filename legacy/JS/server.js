require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY; // Put your Gemini API key in .env

const greetings = [
    "hi", "hello", "hlo", "hey", "good morning", "good afternoon", "good evening"
];

function isGreeting(message) {
    // Remove punctuation and extra spaces
    const cleaned = message.replace(/[.,!?]/g, '').trim().toLowerCase();
    return greetings.some(greet => cleaned === greet);
}

// Simple chat endpoint
app.post('/chat', async (req, res) => {
    const userMessage = req.body.message || '';
    if (isGreeting(userMessage)) {
        return res.json({ reply: "Hello! How can I assist you today? Please describe your question or symptoms in detail." });
    }

    const contents = [
        { role: "user", parts: [{ text: "You are a medical assistant. If the user describes symptoms, provide possible over-the-counter recommendations or general advice. Always include a disclaimer to consult a real doctor for prescriptions." }] },
        { role: "user", parts: [{ text: req.body.message }] }
    ];

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents })
            }
        );

        const data = await response.json();
        console.log('Gemini API response:', data);
        let reply;
        if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
            reply = data.candidates[0].content.parts[0].text;
        } else if (data.error && data.error.message) {
            reply = "Gemini API error: " + data.error.message;
        } else {
            reply = "Sorry, I couldn't get a response from Gemini.";
        }

        res.json({ reply });
    } catch (err) {
        console.error(err);
        res.status(500).json({ reply: "Sorry, something went wrong with the AI response." });
    }
});

// Start server
app.listen(port, () => {
    console.log(`AI Chat server running at http://localhost:${port}`);
});