import type { D1Database } from '@cloudflare/workers-types';
import { getRequestEvent } from '$app/server';

export function db(): D1Database {
	const req = getRequestEvent();
	return req.platform?.env.DB!;
}
