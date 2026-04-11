const form = document.getElementById('translate-form');
const sourceTextEl = document.getElementById('source-text');
const targetLanguageEl = document.getElementById('target-language');
const conversationLog = document.getElementById('conversation-log');
const translateBtn = document.getElementById('translate-btn');
const MAX_TEXT_LENGTH = 1200;
const DISALLOWED_SYMBOLS = new Set(['{', '}', '$', '\\', '`']);
const ALLOWED_TEXT_SYMBOLS = new Set([' ', '\n', '\t', '.', ',', '!', '?', ';', ':', '\'', '"', '(', ')', '-', '¿', '¡']);

function sanitizeUserText(text, options = {}) {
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

function validateTextInput(rawText) {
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

sourceTextEl.addEventListener('input', () => {
    const cleaned = sanitizeUserText(sourceTextEl.value, { trim: false });
    if (cleaned !== sourceTextEl.value) {
        sourceTextEl.value = cleaned;
    }

    if (sourceTextEl.value.length > MAX_TEXT_LENGTH) {
        sourceTextEl.value = sourceTextEl.value.slice(0, MAX_TEXT_LENGTH);
    }
});

async function handleTranslate(event) {
    event.preventDefault();

    const validation = validateTextInput(sourceTextEl.value);
    const text = validation.text;
    const language = targetLanguageEl.value;

    if (!validation.valid) {
        showError(validation.error);
        return;
    }

    const languageLabel = targetLanguageEl.options[targetLanguageEl.selectedIndex].text;
    const { userBubble, aiBubble, aiText } = appendMessage(text, languageLabel, language);
    sourceTextEl.value = '';

    try {
        await translateText(text, language, aiText);
    } catch (error) {
        userBubble.remove();
        aiBubble.remove();
        showError(error.message);
    }
}

form.addEventListener('submit', handleTranslate);

translateBtn.addEventListener('click', async (event) => {
    event.preventDefault();
    await handleTranslate(event);
});

async function translateText(sourceText, targetLanguage, targetElement) {
    const response = await fetch('/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceText, targetLanguage }),
    });

    if (!response.ok) {
        const errorText = await response.text();

        try {
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.error || 'Translation failed.');
        } catch {
            throw new Error(errorText || 'Translation failed.');
        }
    }

    if (!response.body) {
        throw new Error('Translation stream unavailable.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    targetElement.textContent = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        targetElement.textContent += decoder.decode(value, { stream: true });
        conversationLog.scrollTop = conversationLog.scrollHeight;
    }

    targetElement.textContent += decoder.decode();
}

function createUserBubble(text, onEdit) {
    const userBubble = document.createElement('div');
    userBubble.className = 'message message-user';

    const header = document.createElement('div');
    header.className = 'message-header';

    const label = document.createElement('span');
    label.className = 'message-label';
    label.textContent = 'You';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.type = 'button';
    editBtn.setAttribute('aria-label', 'Edit message');
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', onEdit);

    const content = document.createElement('p');
    content.className = 'user-text-content';
    content.textContent = text;

    header.appendChild(label);
    header.appendChild(editBtn);
    userBubble.appendChild(header);
    userBubble.appendChild(content);

    return userBubble;
}

function renderUserBubble(userBubble, text, onEdit) {
    const nextBubble = createUserBubble(text, onEdit);
    userBubble.replaceChildren(...nextBubble.childNodes);
}

function appendMessage(original, languageLabel, language) {
    const placeholder = document.getElementById('chat-placeholder');
    if (placeholder) placeholder.remove();

    const aiBubble = document.createElement('div');
    aiBubble.className = 'message message-ai';

    const aiLabel = document.createElement('span');
    aiLabel.className = 'message-label';
    aiLabel.textContent = languageLabel;

    const aiText = document.createElement('p');
    aiBubble.appendChild(aiLabel);
    aiBubble.appendChild(aiText);

    const userBubble = createUserBubble(original, () => editMessage(userBubble, aiText, language));

    conversationLog.appendChild(userBubble);
    conversationLog.appendChild(aiBubble);
    conversationLog.scrollTop = conversationLog.scrollHeight;

    return { userBubble, aiBubble, aiText };
}

function editMessage(userBubble, aiText, language) {
    const currentText = userBubble.querySelector('.user-text-content')?.textContent || '';

    const textarea = document.createElement('textarea');
    textarea.className = 'edit-textarea';
    textarea.value = currentText;

    const label = document.createElement('span');
    label.className = 'message-label';
    label.textContent = 'You';

    const buttons = document.createElement('div');
    buttons.className = 'edit-buttons';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'save-btn';
    saveBtn.type = 'button';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'cancel-btn';
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';

    buttons.appendChild(saveBtn);
    buttons.appendChild(cancelBtn);
    userBubble.replaceChildren(label, textarea, buttons);

    textarea.focus();
    textarea.select();

    textarea.addEventListener('input', () => {
        const cleaned = sanitizeUserText(textarea.value, { trim: false });
        if (cleaned !== textarea.value) {
            textarea.value = cleaned;
        }

        if (textarea.value.length > MAX_TEXT_LENGTH) {
            textarea.value = textarea.value.slice(0, MAX_TEXT_LENGTH);
        }
    });

    cancelBtn.addEventListener('click', () => {
        renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiText, language));
    });

    saveBtn.addEventListener('click', async () => {
        const validation = validateTextInput(textarea.value);
        const nextText = validation.text;

        if (!validation.valid) {
            showError(validation.error);
            return;
        }

        if (nextText === currentText) {
            renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiText, language));
            return;
        }

        renderUserBubble(userBubble, nextText, () => editMessage(userBubble, aiText, language));
        aiText.textContent = 'Translating...';

        try {
            await translateText(nextText, language, aiText);
        } catch (error) {
            renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiText, language));
            aiText.textContent = '';
            showError(error.message);
        }
    });
}

function showError(message) {
    const error = document.createElement('p');
    error.className = 'error-message';
    error.textContent = message;
    conversationLog.appendChild(error);
    setTimeout(() => error.remove(), 4000);
}
