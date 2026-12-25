/** @type {import('./$types').PageLoad} */
export async function load({ fetch, params }) {
	// only used to link to the category settings, so the page works without them
	const categories = await fetch(`/api/admin/guilds/${params.guild}/categories`, {
		credentials: 'include'
	})
		.then((response) => (response.ok ? response.json() : []))
		.catch(() => []);
	return { categories };
}
