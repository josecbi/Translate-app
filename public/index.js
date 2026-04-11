import { appendMessage, renderUserBubble } from './utils/messages.js';
import { translateText } from './utils/translation.js';
import {
    clearError,
    createErrorBanner,
    hideLoader,
    setFormLoadingState,
    showError,
    showLoader,
} from './utils/ui.js';
import { attachSanitizedInput, validateTextInput } from './utils/validation.js';

const form = document.getElementById('translate-form');
const sourceTextEl = document.getElementById('source-text');
const targetLanguageEl = document.getElementById('target-language');
const conversationLog = document.getElementById('conversation-log');
const translateBtn = document.getElementById('translate-btn');
const translatorShell = document.getElementById('translator-shell');

const errorBanner = createErrorBanner(translatorShell);
let isTranslating = false;

attachSanitizedInput(sourceTextEl);

async function handleTranslate(event) {
    event.preventDefault();
    clearError(errorBanner);

    if (isTranslating) return;

    const validation = validateTextInput(sourceTextEl.value);
    const text = validation.text;
    const language = targetLanguageEl.value;

    if (!validation.valid) {
        showError(errorBanner, validation.error);
        return;
    }

    const languageLabel = targetLanguageEl.options[targetLanguageEl.selectedIndex].text;
    const { userBubble, aiBubble, aiText } = appendMessage(
        conversationLog,
        text,
        languageLabel,
        () => editMessage(userBubble, aiBubble, aiText, language),
    );

    sourceTextEl.value = '';
    showLoader(aiText);
    setFormLoadingState(form, translateBtn, true);
    isTranslating = true;

    try {
        aiBubble.classList.remove('message-error');
        await translateText(text, language, aiText, conversationLog, hideLoader);
    } catch (error) {
        hideLoader(aiText);
        aiText.textContent = `Error: ${error.message}`;
        aiBubble.classList.add('message-error');
        showError(errorBanner, error.message);
    } finally {
        setFormLoadingState(form, translateBtn, false);
        isTranslating = false;
    }
}

form.addEventListener('submit', handleTranslate);

translateBtn.addEventListener('click', async (event) => {
    event.preventDefault();
    await handleTranslate(event);
});

function editMessage(userBubble, aiBubble, aiText, language) {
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

    attachSanitizedInput(textarea);

    cancelBtn.addEventListener('click', () => {
        renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiBubble, aiText, language));
    });

    saveBtn.addEventListener('click', async () => {
        clearError(errorBanner);

        if (isTranslating) {
            showError(errorBanner, 'Please wait for the current translation to finish.');
            return;
        }

        const validation = validateTextInput(textarea.value);
        const nextText = validation.text;

        if (!validation.valid) {
            showError(errorBanner, validation.error);
            return;
        }

        if (nextText === currentText) {
            renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiBubble, aiText, language));
            return;
        }

        renderUserBubble(userBubble, nextText, () => editMessage(userBubble, aiBubble, aiText, language));
        showLoader(aiText);
        setFormLoadingState(form, translateBtn, true);
        isTranslating = true;

        try {
            aiBubble.classList.remove('message-error');
            await translateText(nextText, language, aiText, conversationLog, hideLoader);
        } catch (error) {
            hideLoader(aiText);
            renderUserBubble(userBubble, currentText, () => editMessage(userBubble, aiBubble, aiText, language));
            aiText.textContent = `Error: ${error.message}`;
            aiBubble.classList.add('message-error');
            showError(errorBanner, error.message);
        } finally {
            setFormLoadingState(form, translateBtn, false);
            isTranslating = false;
        }
    });
}
