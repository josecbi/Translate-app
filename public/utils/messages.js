export function createUserBubble(text, onEdit) {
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

export function renderUserBubble(userBubble, text, onEdit) {
    const nextBubble = createUserBubble(text, onEdit);
    userBubble.replaceChildren(...nextBubble.childNodes);
}

export function appendMessage(conversationLog, original, languageLabel, onEdit) {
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

    const userBubble = createUserBubble(original, onEdit);

    conversationLog.appendChild(userBubble);
    conversationLog.appendChild(aiBubble);
    conversationLog.scrollTop = conversationLog.scrollHeight;

    return { userBubble, aiBubble, aiText };
}
