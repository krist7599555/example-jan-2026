/**
 * This File is Auto Generated from ./autocrud.ts Do Not Edit
 **/

import * as v from 'valibot';
import type * as M from './model';

export const userSchema = v.object({
	id: v.number(),
	username: v.string(),
	password: v.string(),
	display_name: v.string(),
	created_at: v.number(),
	updated_at: v.number()
}) satisfies v.GenericSchema<M.User>;
export const userCreateFormSchema = v.omit(userSchema, ['id', 'created_at', 'updated_at']);
export const userUpdateFormSchema = v.omit(userSchema, ['created_at', 'updated_at']);

export const taskSchema = v.object({
	id: v.number(),
	slug: v.string(),
	title: v.string(),
	content: v.string(),
	created_at: v.number(),
	updated_at: v.number()
}) satisfies v.GenericSchema<M.Task>;
export const taskCreateFormSchema = v.omit(taskSchema, ['id', 'created_at', 'updated_at']);
export const taskUpdateFormSchema = v.omit(taskSchema, ['created_at', 'updated_at']);

export const submissionSchema = v.object({
	id: v.number(),
	user_id: v.number(),
	task_id: v.number(),
	code: v.string(),
	lang: v.string(),
	result: v.string(),
	detail: v.string(),
	created_at: v.number(),
	updated_at: v.number()
}) satisfies v.GenericSchema<M.Submission>;
export const submissionCreateFormSchema = v.omit(submissionSchema, [
	'id',
	'created_at',
	'updated_at'
]);
export const submissionUpdateFormSchema = v.omit(submissionSchema, ['created_at', 'updated_at']);
