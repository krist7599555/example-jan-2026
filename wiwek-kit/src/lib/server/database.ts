import type { D1Database } from '@cloudflare/workers-types';

export var db: D1Database;

export function setDatabase(d1: D1Database) {
	db = d1;
}
