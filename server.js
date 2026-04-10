import 'dotenv/config'
import express from "express"
import sanitizeHtml from "sanitize-html"
import OpenAI from "openai"

const PORT = process.env.PORT ?? 3000
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'
const AI_URL = process.env.AI_URL || undefined
const ALLOWED_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ja', 'zh']
const MAX_TEXT_LENGTH = 1200
const DISALLOWED_SYMBOLS = new Set(['{', '}', '$', '\\', '`'])
const ALLOWED_TEXT_SYMBOLS = new Set([' ', '\n', '\t', '.', ',', '!', '?', ';', ':', '\'', '"', '(', ')', '-', '¿', '¡'])

if (!process.env.OPENAI_API_KEY) {
    console.error('Missing OPENAI_API_KEY in environment variables.')
    process.exit(1)
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    ...(AI_URL && { baseURL: AI_URL }),
})

const app = express()

app.disable('x-powered-by')
app.use(express.static("public"))
app.use(express.json({ limit: '10kb' }))

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' https://cdn.jsdelivr.net; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
    next()
})

function sanitizeUserText(value) {
    const purified = sanitizeHtml(String(value ?? ''), { allowedTags: [], allowedAttributes: {} })

    let cleaned = ''
    for (const char of purified) {
        const code = char.charCodeAt(0)
        const isControl = (code <= 31 && code !== 10 && code !== 9) || code === 127

        if (isControl) continue
        if (DISALLOWED_SYMBOLS.has(char)) continue

        cleaned += char
    }

    return cleaned.trim()
}

function isLetter(char) {
    return char.toLocaleLowerCase() !== char.toLocaleUpperCase()
}

function containsLetter(text) {
    for (const char of text) {
        if (isLetter(char)) return true
    }

    return false
}

function hasOnlyAllowedTextChars(text) {
    for (const char of text) {
        if (isLetter(char)) continue
        if (ALLOWED_TEXT_SYMBOLS.has(char)) continue
        if (char >= '0' && char <= '9') continue

        return false
    }

    return true
}

function validateSourceText(value) {
    const text = sanitizeUserText(value)

    if (!text) {
        return { valid: false, text: '', error: 'Source text is required.' }
    }

    if (text.length > MAX_TEXT_LENGTH) {
        return { valid: false, text: '', error: `Text exceeds maximum length (${MAX_TEXT_LENGTH}).` }
    }

    if (!containsLetter(text)) {
        return { valid: false, text: '', error: 'Source text must contain letters.' }
    }

    if (!hasOnlyAllowedTextChars(text)) {
        return { valid: false, text: '', error: 'Invalid characters in source text.' }
    }

    return { valid: true, text, error: '' }
}

app.post('/translate', async (req, res) => {
    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Unsupported content type.' })
    }

    const { sourceText, targetLanguage } = req.body ?? {}
    const sourceValidation = validateSourceText(sourceText)
    const cleanLanguage = sanitizeHtml(String(targetLanguage ?? ''), { allowedTags: [], allowedAttributes: {} }).trim()

    if (!sourceValidation.valid) {
        return res.status(400).json({ error: sourceValidation.error })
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
                    content: `Translate to ${cleanLanguage}:\n\n${sourceValidation.text}`,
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