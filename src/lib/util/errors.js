import { CATEGORY_DOCS, GENERAL_DOCS } from '../docs/settings.js';

/**
 * The part of an error that says what to do, or null if there isn't one. The bot's validation messages name the
 * field as it's stored (`Invalid value for "staleAfter": …`), so it's replaced by the name on the page.
 * @param {any} error an Error, a string, or an API response
 * @returns {string | null}
 */
export function errorMessage(error) {
	const message = typeof error === 'string' ? error : error?.message;
	// error pages get the API's response as JSON text; the whole response is shown for those
	if (typeof message !== 'string' || !message || /^\s*[{[]/.test(message)) return null;
	return message.replace(/^Invalid value for "(\w+)([^"]*)": /, (_, field) => {
		const doc = GENERAL_DOCS[field] ?? CATEGORY_DOCS[field];
		return `${doc?.label ?? field}: `;
	});
}
