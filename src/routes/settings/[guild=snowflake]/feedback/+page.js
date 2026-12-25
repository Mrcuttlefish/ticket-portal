import { redirect } from '@sveltejs/kit';

// this page only linked to one that doesn't exist; ratings are on the statistics page
/** @type {import('./$types').PageLoad} */
export async function load({ params, parent }) {
	const { guild } = await parent();
	redirect(307, `/settings/${params.guild}${guild.viaDashboardRole ? '' : '/statistics'}`);
}
