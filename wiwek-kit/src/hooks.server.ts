import { setDatabase } from '$lib/server/database';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	setDatabase(event.platform?.env.DB!)
	const response = await resolve(event);
	return response;
};