// Serves the built site (build/handler.js) the way the bot does, with a mock API in front.
// Requests the mock received are exposed at GET /__requests for assertions.
import http from 'node:http';
import { handler } from '../../build/handler.js';
import * as f from './fixtures.js';

const port = Number(process.env.PORT || 5173);
const requests = [];

// portal state (mutable: replies and closes)
const tickets = f.portalTickets();
// the server owner's ID; undefined behaves like an older bot that doesn't send ownerId
let ownerId;
const polls = f.polls();
const messages = f.portalMessages();
/** @type {Map<string, Set<import('node:http').ServerResponse>>} */
const streams = new Map();
const emit = (ticketId, event, data) => {
	for (const res of streams.get(ticketId) ?? [])
		res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

const json = (res, status, body) => {
	res.writeHead(status, { 'content-type': 'application/json' });
	res.end(JSON.stringify(body));
};

const readBody = (req) =>
	new Promise((resolve) => {
		let body = '';
		req.on('data', (c) => (body += c));
		req.on('end', () => resolve(body));
	});

const g = `/api/admin/guilds/${f.GUILD_ID}`;

/** tests can use a server that hasn't been set up yet (no categories, panels or tickets) with a cookie */
const isNew = (req) => /(?:^|;\s*)e2e_new_server=1/.test(req.headers.cookie ?? '');

http
	.createServer(async (req, res) => {
		const url = new URL(req.url, 'http://localhost');
		const p = url.pathname;
		if (p === '/__requests') return json(res, 200, requests);
		if (p === '/__owner' && req.method === 'POST') {
			ownerId = JSON.parse((await readBody(req)) || '{}').ownerId ?? undefined;
			return json(res, 200, { ok: true });
		}
		if (!p.startsWith('/api/') && p !== '/__emit') return handler(req, res);

		const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : null;
		requests.push({ method: req.method, path: p, body });

		if (p === '/api/users/@me') return json(res, 200, f.user);
		if (p === '/api/guilds') return json(res, 200, [f.portalGuild]);
		if (p === `/api/guilds/${f.GUILD_ID}`) return json(res, 200, f.portalGuild);
		const base = `/api/guilds/${f.GUILD_ID}/tickets`;
		if (p === base) {
			const open = url.searchParams.get('open');
			const q = (url.searchParams.get('q') ?? '').toLowerCase();
			let list = tickets.filter(
				(t) =>
					(open === null || open === '' || String(t.open) === open) &&
					(!q || (t.topic ?? '').toLowerCase().includes(q) || String(t.number) === q)
			);
			list = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
			return json(res, 200, { tickets: list, users: f.portalUsers, next: null });
		}
		const m = p.match(new RegExp(`^${base}/(\\d+)(/messages|/close|/events)?$`));
		if (m) {
			const [, id, sub] = m;
			const ticket = tickets.find((t) => t.id === id);
			if (!ticket) return json(res, 404, { error: 'Not Found', message: 'Unknown ticket' });
			if (!sub && req.method === 'GET') {
				return json(res, 200, {
					...ticket,
					// same shape as the bot's GET /tickets/:ticket (no users map)
					questionAnswers: [
						{ label: 'Email', questionId: 'q1', type: 'TEXT', value: 'me@example.com' }
					],
					closedReason: ticket.closedReason ?? null,
					feedback: null,
					permissions: {
						isStaff: ticket.open,
						canReply: ticket.open,
						canReplyAnonymously: ticket.open,
						canClose: ticket.open
					}
				});
			}
			if (sub === '/messages' && req.method === 'GET') {
				return json(res, 200, { messages: messages[id], next: null });
			}
			if (sub === '/messages' && req.method === 'POST') {
				if (req.headers['content-type'] !== 'application/json')
					return json(res, 415, { error: 'JSON only' });
				const { anonymous, content } = JSON.parse(body);
				if (!ticket.open)
					return json(res, 403, { error: 'Forbidden', message: 'This ticket is closed.' });
				if (!content || content.length > 2000)
					return json(res, 400, {
						error: 'Bad Request',
						message: 'content must be 1-2000 characters'
					});
				const message = {
					id: String(BigInt('500000000000000000') + BigInt(messages[id].length)),
					author: {
						id: anonymous ? '0' : f.user.id,
						username: anonymous ? 'Staff' : 'admin',
						displayName: anonymous ? 'Staff' : 'Admin',
						avatar: null,
						bot: false,
						roleColour: null
					},
					content,
					embeds: [],
					attachments: [],
					createdAt: new Date().toISOString(),
					editedAt: null,
					deleted: false,
					viaWeb: true
				};
				messages[id].push(message);
				emit(id, 'message', message);
				return json(res, 201, { message });
			}
			if (sub === '/close' && req.method === 'POST') {
				ticket.open = false;
				ticket.closedAt = new Date().toISOString();
				ticket.closedReason = JSON.parse(body || '{}').reason ?? null;
				emit(id, 'ticket-closed', { id });
				return json(res, 200, { closed: true });
			}
			if (sub === '/events') {
				res.writeHead(200, {
					'content-type': 'text/event-stream',
					'cache-control': 'no-cache',
					connection: 'keep-alive'
				});
				res.write(`event: ready\ndata: ${JSON.stringify({ ticketId: id })}\n\n`);
				if (!streams.has(id)) streams.set(id, new Set());
				streams.get(id).add(res);
				req.on('close', () => streams.get(id).delete(res));
				return;
			}
		}
		if (p === '/__emit' && req.method === 'POST') {
			const { ticket, event, data } = JSON.parse(body);
			emit(ticket, event, data);
			return json(res, 200, { ok: true });
		}
		if (p === '/api/client') return json(res, 200, f.client);
		if (p === '/api/admin/guilds') return json(res, 200, [{ ...f.guild, added: true }]);
		if (p === g) {
			// tests can sign in "with a dashboard role" (settings only) with a cookie
			const viaDashboardRole = /(?:^|;\s*)e2e_dashboard_role=1/.test(req.headers.cookie ?? '');
			const guild = {
				...f.guild,
				...(ownerId ? { ownerId, canManageData: ownerId === f.user.id } : {}),
				...(isNew(req) ? { stats: { ...f.guild.stats, categories: [], tickets: 0 } } : {})
			};
			// like the bot, no ticket statistics for dashboard roles
			const stats = {
				categories: guild.stats.categories.map(({ id, name }) => ({ id, name })),
				tags: guild.stats.tags
			};
			const all = ['general', 'categories', 'panels', 'tags', 'polls', 'history'];
			// e2e_permissions=tags.panels limits what the role can do; without it, it can do everything
			const only = (req.headers.cookie ?? '').match(/(?:^|;\s*)e2e_permissions=([\w.]+)/)?.[1];
			const dashboardPermissions = only ? only.split('.') : all;
			return json(
				res,
				200,
				viaDashboardRole ? { ...guild, stats, viaDashboardRole, dashboardPermissions } : guild
			);
		}
		if (p === `${g}/export`) {
			// the bot only lets the owner export; an unknown owner is treated as "not you"
			if (ownerId !== f.user.id)
				return json(res, 403, {
					error: 'Forbidden',
					message: "Only the server's owner can do this.",
					statusCode: 403
				});
			res.writeHead(200, {
				'content-type': 'application/zip',
				'content-disposition': 'attachment; filename="tickets-export.zip"'
			});
			return res.end('PK');
		}
		if (p === `${g}/categories` && isNew(req)) {
			return req.method === 'POST'
				? json(res, 200, { id: 2, ...JSON.parse(body) })
				: json(res, 200, []);
		}
		if (p === `${g}/history` && isNew(req)) return json(res, 200, { entries: [], total: 0 });
		if (p === `${g}/categories`) {
			const viaDashboardRole = /(?:^|;\s*)e2e_dashboard_role=1/.test(req.headers.cookie ?? '');
			return json(res, 200, [
				{
					...f.category(),
					stats: viaDashboardRole ? undefined : { avgResolutionTime: '1h', avgResponseTime: '5m' }
				}
			]);
		}
		if (p === `${g}/categories/${f.CATEGORY_ID}`) {
			return req.method === 'GET'
				? json(res, 200, f.category())
				: json(res, 200, { id: f.CATEGORY_ID });
		}
		if (p === `${g}/categories/999`) {
			// an API error whose message contains attacker-controlled HTML
			return json(res, 404, {
				error: 'Not Found',
				message: 'Unknown <img src=x onerror=alert(1)> category'
			});
		}
		if (p === `${g}/data`) {
			const query = url.searchParams.get('query');
			if (query === 'channels.cache') return json(res, 200, f.channels);
			if (query === 'roles.cache') return json(res, 200, f.roles);
			return json(res, 200, []);
		}
		if (p === `${g}/settings`) {
			// a PATCH answers with the saved settings, like the bot does
			// tests can turn on Discord's new layout with a cookie (pages load settings both in SSR and the browser)
			const settings = /(?:^|;\s*)e2e_v2=1/.test(req.headers.cookie ?? '')
				? { ...f.settings(), componentsV2: true }
				: f.settings();
			return req.method === 'GET'
				? json(res, 200, settings)
				: json(res, 200, { ...f.settings(), ...JSON.parse(body || '{}') });
		}
		if (p === `${g}/panels` && req.method === 'POST') return json(res, 200, {});
		if (p === `${g}/tags`) return json(res, 200, f.tags());
		if (p === `${g}/polls` && req.method === 'GET')
			return json(res, 200, { polls: polls, next: null });
		if (p === `${g}/polls`) {
			const { options, channel, ...poll } = JSON.parse(body);
			return json(res, 200, {
				...f.polls()[0],
				...poll,
				channel: f.channels.find(({ id }) => id === channel),
				createdBy: poll.anonymous ? null : f.polls()[0].createdBy,
				id: 'new',
				options: options.map((label) => ({ label, votes: poll.anonymous ? null : 0 })),
				voters: 0
			});
		}
		const pollMatch = p.match(new RegExp(`^${g}/polls/([\\w-]+)(/close)?$`));
		if (pollMatch) {
			const poll = polls.find(({ id }) => id === pollMatch[1]);
			if (!poll) return json(res, 404, { error: 'Not Found', message: 'Unknown poll' });
			if (req.method === 'DELETE') return json(res, 200, true);
			if (pollMatch[2]) {
				const votes = [3, 1];
				return json(res, 200, {
					...poll,
					closedAt: new Date().toISOString(),
					options: poll.options.map(({ label }, i) => ({ label, votes: votes[i] }))
				});
			}
			return json(res, 200, {
				...poll,
				voterList: [[{ id: '50', displayName: 'Alex', avatar: null }], []]
			});
		}
		if (p === `${g}/statistics`) return json(res, 200, f.statistics());
		if (p === `${g}/history`) return json(res, 200, f.history(url.searchParams));
		if (p.startsWith(`${g}/tags/`)) return json(res, 200, JSON.parse(body || '{}'));
		if (p === '/api/locales') return json(res, 200, ['en-GB', 'fr']);
		// echo the path back, like a real API error might, to test that error pages escape it
		return json(res, 404, {
			error: 'Not Found',
			message: `Unknown route ${decodeURIComponent(p)}`
		});
	})
	.listen(port, '127.0.0.1', () => console.log(`e2e server on http://127.0.0.1:${port}`));
