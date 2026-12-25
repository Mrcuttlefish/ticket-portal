export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 10;
export const MAX_QUESTION = 250;
export const MAX_OPTION = 80;

const HOUR = 60 * 60 * 1000;

/** How long a poll can be open for, like the choices of the bot's /poll command. */
export const DURATIONS = [
	['', 'Until someone closes it'],
	[10 * 60 * 1000, '10 minutes'],
	[HOUR, '1 hour'],
	[4 * HOUR, '4 hours'],
	[12 * HOUR, '12 hours'],
	[24 * HOUR, '1 day'],
	[3 * 24 * HOUR, '3 days'],
	[7 * 24 * HOUR, '1 week'],
	[14 * 24 * HOUR, '2 weeks'],
	[30 * 24 * HOUR, '30 days']
];

/** A new poll's form. `privacy` starts empty, so nobody posts a named poll thinking it's anonymous. */
export const emptyPoll = () => ({
	channel: '',
	duration: '',
	maxChoices: 1,
	options: ['', ''],
	privacy: '',
	question: '',
	results: ''
});

/**
 * Form state → what the bot's API expects. Throws what to fix if something is missing.
 * @param {ReturnType<typeof emptyPoll>} form
 */
export function pollFromForm(form) {
	const question = form.question.trim();
	if (!question) throw new Error('Enter a question.');
	const options = form.options.map((option) => option.trim()).filter(Boolean);
	if (options.length < MIN_OPTIONS) throw new Error(`Enter at least ${MIN_OPTIONS} options.`);
	if (new Set(options.map((option) => option.toLowerCase())).size !== options.length)
		throw new Error('Every option must be different.');
	if (!['anonymous', 'named'].includes(form.privacy))
		throw new Error('Choose whether the poll is named or anonymous.');
	if (!form.channel) throw new Error('Choose a channel.');
	return {
		anonymous: form.privacy === 'anonymous',
		channel: form.channel,
		duration: form.duration ? Number(form.duration) : null,
		// an option may have been removed since the limit was chosen
		maxChoices: Math.min(Number(form.maxChoices) || 1, options.length),
		options,
		question,
		// null: the bot's default, which hides anonymous polls' results until they close
		results: form.results || null
	};
}

/**
 * An option's share of the members who voted, in percent. Several options can add up to more than 100% if members
 * can choose more than one.
 * @param {{ voters: number }} poll
 * @param {{ votes: number | null }} option
 */
export const share = (poll, option) =>
	poll.voters && option.votes ? Math.round((option.votes / poll.voters) * 100) : 0;
