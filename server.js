const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables from .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Support larger text inputs for source code
app.use(express.static('public'));

/**
 * Helper to call the Google Gemini API using native fetch
 */
async function callGemini(apiKey, model, prompt, systemInstruction = '') {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  const body = {
    contents: [
      {
        parts: [
          {
            text: prompt
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
    }
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [
        {
          text: systemInstruction
        }
      ]
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gemini API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini API returned an empty response.');
  }

  return text;
}

/**
 * POST /api/generate
 * Generates the README based on user prompt or parameters
 */
app.post('/api/generate', async (req, res) => {
  try {
    const { prompt, systemInstruction, model = 'gemini-2.5-flash' } = req.body;
    
    // API key resolution hierarchy: request header -> env variable
    const apiKey = req.headers['x-api-key'] || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Gemini API Key is missing. Please provide it in the UI settings or configure it on the server.' });
    }

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const text = await callGemini(apiKey, model, prompt, systemInstruction);
    res.json({ text });
  } catch (error) {
    console.error('Generation error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/analyze-files
 * Analyzes file contents/names to extract project info, tech stack, and structure
 */
app.post('/api/analyze-files', async (req, res) => {
  try {
    const { files } = req.body; // Array of { name, content }
    
    const apiKey = req.headers['x-api-key'] || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Gemini API Key is missing. Please provide it in the UI settings or configure it on the server.' });
    }

    if (!files || !Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'No files provided for analysis.' });
    }

    // Compile file headers and snippets to give Gemini context without blowing context limits
    let context = '';
    files.forEach(file => {
      context += `\n--- File: ${file.name} ---\n`;
      // Take first 100 lines/3000 chars of each file
      const snippet = file.content ? file.content.substring(0, 3000) : '';
      context += snippet + '\n';
    });

    const systemInstruction = "You are a software architect that analyzes codebases to extract documentation metadata.";
    const analysisPrompt = `
Analyze the following source files from a software project and output a JSON object containing details about the project.
Files provided:
${context}

Your response must be a valid JSON object ONLY, with no extra text or markdown formatting tags. Match this exact JSON schema:
{
  "projectName": "Name of the project",
  "shortDescription": "One-line description of the project based on the code",
  "techStack": ["List", "of", "technologies", "libraries", "detected"],
  "features": ["Feature 1 description", "Feature 2 description"],
  "installation": ["Step-by-step installation instructions for this codebase"],
  "usage": "Simple description of how to run or use the codebase",
  "fileStructure": "Brief description of the files detected and their purpose"
}
`;

    const rawJson = await callGemini(apiKey, 'gemini-2.5-flash', analysisPrompt, systemInstruction);
    
    // Strip markdown formatting tags if present in the response
    const cleanJsonStr = rawJson.replace(/```json/gi, '').replace(/```/gi, '').trim();
    const result = JSON.parse(cleanJsonStr);

    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error.message);
    res.status(500).json({ error: `Failed to analyze project code: ${error.message}` });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
