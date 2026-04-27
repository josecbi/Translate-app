import sanitizeHtml from 'sanitize-html'

const MAX_TEXT_LENGTH = 1200
const DISALLOWED_SYMBOLS = new Set(['{', '}', '$', '\\', '`'])
const ALLOWED_TEXT_SYMBOLS = new Set([' ', '\n', '\t', '.', ',', '!', '?', ';', ':', '\'', '"', '(', ')', '-', '¿', '¡'])

export function sanitizeUserText(value) {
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

export function isLetter(char) {
    return char.toLocaleLowerCase() !== char.toLocaleUpperCase()
}

export function containsLetter(text) {
    for (const char of text) {
        if (isLetter(char)) return true
    }

    return false
}

export function hasOnlyAllowedTextChars(text) {
    for (const char of text) {
        if (isLetter(char)) continue
        if (ALLOWED_TEXT_SYMBOLS.has(char)) continue
        if (char >= '0' && char <= '9') continue

        return false
    }

    return true
}

export function validateSourceText(value) {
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
