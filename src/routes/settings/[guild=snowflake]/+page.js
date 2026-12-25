import { error, redirect } from '@sveltejs/kit';
import { can } from '$lib/util/permissions';

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params, url }) {
	const fetchOptions = { credentials: 'include' };
	const response = await fetch(`/api/admin/guilds/${params.guild}`, fetchOptions);
	const isJSON = response.headers.get('Content-Type')?.includes('json');
	const body = isJSON ? await response.json() : await response.text();
	if (response.status === 401 && body.elevate) {
		redirect(
			307,
			`/auth/login?r=${encodeURIComponent(url.pathname + url.search)}&role=${body.elevate}`
		);
	} else if (!response.ok) {
		error(response.status, isJSON ? JSON.stringify(body) : body);
	} else {
		// The setup steps need to be right straight after a step is done, but the bot caches the server's statistics, so
		// anything that looks unfinished there is checked again
		const get = (path) =>
			fetch(`/api/admin/guilds/${params.guild}/${path}`, fetchOptions)
				.then((r) => (r.ok ? r.json() : null))
				.catch(() => null);
		const [categories, history] = await Promise.all([
			body.stats.categories.length === 0 && can(body, 'categories') ? get('categories') : null,
			body.stats.tickets > 0 || !can(body, 'history') ? null : get('history?type=panel&limit=1')
		]);
		if (categories?.length)
			body.stats.categories = categories.map(({ id, name }) => ({ id, name }));
		// someone who can't see the history isn't told to send a panel that may already be there
		const panelSent = !history || history.entries.length > 0;
		return {
			panelSent,
			guild: body,
			problems: await (
				await fetch(`/api/admin/guilds/${params.guild}/problems`, fetchOptions)
			).json()
		};
	}
}
