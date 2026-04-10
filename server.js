import 'dotenv/config'
import express from "express"
import sanitizeHtml from "sanitize-html"
import OpenAI from "openai"

const PORT = process.env.PORT ?? 3000
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'
const AI_URL = process.env.AI_URL || undefined
const ALLOWED_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ja', 'zh']

if (!process.env.OPENAI_API_KEY) {
    console.error('Missing OPENAI_API_KEY in environment variables.')
    process.exit(1)
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    ...(AI_URL && { baseURL: AI_URL }),
})

const app = express()

app.use(express.static("public"))
app.use(express.json())

app.post('/translate', async (req, res) => {
    const { sourceText, targetLanguage } = req.body ?? {}

    const cleanText = sanitizeHtml(String(sourceText ?? ''), { allowedTags: [], allowedAttributes: {} }).trim()
    const cleanLanguage = sanitizeHtml(String(targetLanguage ?? ''), { allowedTags: [], allowedAttributes: {} }).trim()

    if (!cleanText) {
        return res.status(400).json({ error: 'Source text is required.' })
    }

    if (!ALLOWED_LANGUAGES.includes(cleanLanguage)) {
        return res.status(400).json({ error: 'Invalid target language.' })
    }

    try {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Transfer-Encoding', 'chunked')
        res.setHeader('X-Content-Type-Options', 'nosniff')

        const stream = await openai.chat.completions.create({
            model: OPENAI_MODEL,
            stream: true,
            messages: [
                {
                    role: 'system',
                    content: 'You are a professional translator. Translate the user\'s text to the requested language. Reply with only the translated text, no explanations.',
                },
                {
                    role: 'user',
                    content: `Translate to ${cleanLanguage}:\n\n${cleanText}`,
                },
            ],
        })

        for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? ''
            if (text) res.write(text)
        }

        res.end()
    } catch (err) {
        console.error('OpenAI error:', err.message)
        if (!res.headersSent) {
            res.status(502).json({ error: 'Translation service unavailable. Please try again.' })
        } else {
            res.end()
        }
    }
})

app.listen(PORT, () => {
    console.log(`Server running in http://localhost:${PORT}`)
})