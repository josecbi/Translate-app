export function createErrorBanner(container) {
    const errorBanner = document.createElement('div');
    errorBanner.id = 'error-banner';
    errorBanner.className = 'error-banner is-hidden';
    errorBanner.setAttribute('role', 'alert');
    errorBanner.setAttribute('aria-live', 'assertive');
    container.prepend(errorBanner);

    return errorBanner;
}

export function showError(errorBanner, message) {
    errorBanner.textContent = message;
    errorBanner.classList.remove('is-hidden');
}

export function clearError(errorBanner) {
    errorBanner.textContent = '';
    errorBanner.classList.add('is-hidden');
}

export function setFormLoadingState(form, translateBtn, isLoading) {
    translateBtn.disabled = isLoading;
    translateBtn.textContent = isLoading ? 'Translating...' : 'Translate';
    form.setAttribute('aria-busy', isLoading ? 'true' : 'false');
}

export function showLoader(targetElement, message = 'Translating') {
    targetElement.replaceChildren();
    targetElement.classList.add('loading-text');

    const spinner = document.createElement('span');
    spinner.className = 'loading-spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.textContent = message;

    targetElement.append(spinner, label);
}

export function hideLoader(targetElement) {
    targetElement.classList.remove('loading-text');
    targetElement.replaceChildren();
}
