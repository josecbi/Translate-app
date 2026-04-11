export const MAX_TEXT_LENGTH = 1200;

const DISALLOWED_SYMBOLS = new Set(['{', '}', '$', '\\', '`']);
const ALLOWED_TEXT_SYMBOLS = new Set([' ', '\n', '\t', '.', ',', '!', '?', ';', ':', "'", '"', '(', ')', '-', '¿', '¡']);

export function sanitizeUserText(text, options = {}) {
    const { trim = true } = options;
    const purified = DOMPurify.sanitize(String(text), {
        ALLOWED_TAGS: [],
        ALLOWED_ATTR: [],
    });

    let cleaned = '';
    for (const char of purified) {
        const code = char.charCodeAt(0);
        const isControl = (code <= 31 && code !== 10 && code !== 9) || code === 127;

        if (isControl) continue;
        if (DISALLOWED_SYMBOLS.has(char)) continue;

        cleaned += char;
    }

    return trim ? cleaned.trim() : cleaned;
}

function isLetter(char) {
    return char.toLocaleLowerCase() !== char.toLocaleUpperCase();
}

function containsLetter(text) {
    for (const char of text) {
        if (isLetter(char)) return true;
    }

    return false;
}

function hasOnlyAllowedTextChars(text) {
    for (const char of text) {
        if (isLetter(char)) continue;
        if (ALLOWED_TEXT_SYMBOLS.has(char)) continue;
        if (char >= '0' && char <= '9') continue;

        return false;
    }

    return true;
}

export function validateTextInput(rawText) {
    const text = sanitizeUserText(rawText);

    if (!text) {
        return { valid: false, text: '', error: 'Please enter text to translate.' };
    }

    if (text.length > MAX_TEXT_LENGTH) {
        return { valid: false, text: '', error: `Text is too long. Max ${MAX_TEXT_LENGTH} characters.` };
    }

    if (!containsLetter(text)) {
        return { valid: false, text: '', error: 'Text must contain letters.' };
    }

    if (!hasOnlyAllowedTextChars(text)) {
        return { valid: false, text: '', error: 'Only text characters are allowed.' };
    }

    return { valid: true, text, error: '' };
}

export function attachSanitizedInput(inputEl) {
    inputEl.addEventListener('input', () => {
        const cleaned = sanitizeUserText(inputEl.value, { trim: false });
        if (cleaned !== inputEl.value) {
            inputEl.value = cleaned;
        }

        if (inputEl.value.length > MAX_TEXT_LENGTH) {
            inputEl.value = inputEl.value.slice(0, MAX_TEXT_LENGTH);
        }
    });
}
