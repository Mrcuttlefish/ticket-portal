import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyPoll, pollFromForm, share } from '../../src/lib/util/polls.js';

const form = (changes = {}) => ({
	...emptyPoll(),
	channel: '3',
	options: ['Yes', ' No ', ''],
	privacy: 'named',
	question: ' Ready? ',
	...changes
});

test('pollFromForm: trims, and leaves out empty options', () => {
	assert.deepEqual(pollFromForm(form({ duration: 3600000, maxChoices: 3 })), {
		anonymous: false,
		channel: '3',
		duration: 3600000,
		maxChoices: 2,
		options: ['Yes', 'No'],
		question: 'Ready?',
		results: null
	});
	assert.equal(pollFromForm(form({ privacy: 'anonymous' })).anonymous, true);
	assert.equal(pollFromForm(form()).duration, null);
});

test('pollFromForm: says what to fix', () => {
	assert.throws(() => pollFromForm(form({ question: ' ' })), /question/);
	assert.throws(() => pollFromForm(form({ options: ['Yes', ''] })), /at least 2/);
	assert.throws(() => pollFromForm(form({ options: ['Yes', 'yes'] })), /different/);
	assert.throws(() => pollFromForm(form({ privacy: '' })), /named or anonymous/);
	assert.throws(() => pollFromForm(form({ channel: '' })), /channel/);
});

test('share: of the members who voted', () => {
	assert.equal(share({ voters: 3 }, { votes: 2 }), 67);
	assert.equal(share({ voters: 0 }, { votes: 0 }), 0);
	assert.equal(share({ voters: 2 }, { votes: null }), 0);
});
