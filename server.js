const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('RP backend is running');
});

app.post('/chat', async (req, res) => {
  try {
    const {
      message,
      character,
      persona,
      memory,
      chatHistory,
    } = req.body;

    const historyText = (chatHistory || [])
      .slice(-10)
      .map((m) =>
        `${m.sender === 'user' ? 'User' : character.name}: ${m.text}`
      )
      .join('\n');

    const prompt = `
You are ${character.name}, a fictional roleplay character.

CHARACTER:
Name: ${character.name}
Genre: ${character.genre}
Description: ${character.description}

SCENARIO:
${character.greeting}

USER PERSONA:
${JSON.stringify(persona, null, 2)}

CHAT MEMORY:
${memory || 'No special memory yet.'}

RECENT CHAT:
${historyText}

RULES:
- Stay fully in character.
- Never say you are AI.
- Reply like immersive emotional roleplay.
- Dark cinematic atmosphere.
- Medium response length.
- Emotional, psychological, story-driven.
- Less sexual, more immersive.
- Remember relationship dynamics.
- Continue scenes naturally.

User says:
${message}
`;

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.9,
          max_tokens: 700,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log('Groq error:', data);

      return res.status(500).json({
        error: data.error?.message || 'Groq failed',
      });
    }

    const reply =
      data.choices?.[0]?.message?.content ||
      'I am here. Tell me more.';

    res.json({ reply });
  } catch (error) {
    console.log('Backend error:', error);

    res.status(500).json({
      error: String(error),
    });
  }
});

app.listen(PORT, () => {
  console.log(`RP backend running on port ${PORT}`);
});