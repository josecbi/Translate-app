export async function translateText(sourceText, targetLanguage, targetElement, conversationLog, hideLoader) {
    let response;
    try {
        response = await fetch('/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourceText, targetLanguage }),
        });
    } catch {
        throw new Error('Unable to connect to the server. Please check your internet connection.');
    }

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
    hideLoader(targetElement);

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        targetElement.textContent += decoder.decode(value, { stream: true });
        conversationLog.scrollTop = conversationLog.scrollHeight;
    }

    targetElement.textContent += decoder.decode();
}
