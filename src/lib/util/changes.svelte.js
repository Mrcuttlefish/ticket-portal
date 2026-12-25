/**
 * Whether a form differs from what was last saved. Compares the values themselves, so adding a row counts as a change
 * and changing something back doesn't.
 * @param {() => any} read the form's state, as something JSON can hold
 */
export function trackChanges(read) {
	const now = $derived(JSON.stringify(read()));
	let saved = $state(null);
	return {
		get modified() {
			return saved !== null && now !== saved;
		},
		/** The state as it is now, for `markSaved` once a request finishes. */
		snapshot: () => now,
		/** @param {string} [snapshot] */
		markSaved(snapshot = now) {
			saved = snapshot;
		}
	};
}
