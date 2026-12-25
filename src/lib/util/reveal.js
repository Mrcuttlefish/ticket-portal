import { DOCS } from '$lib/docs/settings';

/** Open the closed sections around an element, so it can be seen. */
export function openAround(element) {
	for (let node = element; node; node = node.parentElement) {
		if (node instanceof HTMLDetailsElement) node.open = true;
	}
}

/**
 * Scroll to a section or setting by id, opening the section it's in.
 * @param {string} id
 */
export function reveal(id) {
	const element = id && document.getElementById(id);
	if (!element) return;
	openAround(element);
	element.scrollIntoView({ block: 'start' });
	history.replaceState(history.state, '', `#${id}`);
	if (id.startsWith('setting-')) {
		element.classList.add('highlight');
		setTimeout(() => element.classList.remove('highlight'), 2000);
		element.querySelector('input, select, textarea')?.focus({ preventScroll: true });
	}
}

/**
 * Go to the setting in the URL (e.g. #setting-staleAfter), once the page is shown. Some settings only show when
 * another one is on; for those, go to their section.
 * @param {'general' | 'category'} page
 */
export function revealHash(page) {
	const id = decodeURIComponent(window.location.hash.slice(1));
	if (!id) return;
	if (document.getElementById(id)) return reveal(id);
	reveal(DOCS[page][id.replace(/^setting-/, '')]?.section);
}
