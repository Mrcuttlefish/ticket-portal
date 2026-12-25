<script>
	import { base } from '$app/paths';
	import cookie from 'cookie';
	import ms from 'ms';
	import { avatarUrl } from '$lib/api/tickets';
	/** @type {{user: any, theme: any, home?: string}} */
	let { user, theme, home = base + '/settings' } = $props();

	const toggle = () => {
		document.cookie = cookie.serialize('theme', theme === 'dark' ? 'light' : 'dark', {
			maxAge: ms('1y') / 1000,
			path: '/',
			sameSite: 'lax'
		});
		window.location = window.location;
	};
</script>

<div
	class="my-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-700 sm:px-8"
>
	<a href={home}>
		<img src="/assets/wordmark-{theme}.png" class="h-8" alt="Discord Tickets" />
	</a>
	<div class="flex items-center gap-4">
		<span class="flex items-center gap-3">
			<img src={avatarUrl(user)} class="h-8 rounded-full" alt="" />
			{user.username}
		</span>
		<button
			type="button"
			class="p-1 text-lg transition duration-300 hover:text-blurple"
			title="Switch to {theme === 'dark' ? 'light' : 'dark'} mode"
			aria-label="Switch to {theme === 'dark' ? 'light' : 'dark'} mode"
			onclick={toggle}
		>
			<i class="fa-solid {theme === 'dark' ? 'fa-moon' : 'fa-sun'}"></i>
		</button>
		<a
			href="/auth/logout"
			data-sveltekit-reload
			class="text-sm text-gray-500 transition duration-300 hover:text-blurple dark:text-slate-400"
			>Log out</a
		>
	</div>
</div>
