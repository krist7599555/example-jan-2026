/**
* This File is Auto Generated from ./autocrud.ts Do Not Edit
**/

import { error, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { command, form, query } from '$app/server';
import { db } from '$lib/server/database';
import * as s from '$lib/schema'
import type * as M from '$lib/model'


const helper = {
  throw_if_nil: (status: number, error_message: string) => <T>(res: T | undefined | null) => {
    if (!res) throw error(status, error_message);
    return res as T;
  },
  throw_if_fail: (status: number, error_message: string) => <T extends { success: boolean }>(res: T): T => {
    if (!res.success) throw error(status, error_message);
    return res
  },
  get_results: <T extends { results: any }>(res: T): T["results"] => {
    return res.results
  },
}

// 
// --- User Remote Function ---
// 

export const getUsers = query(async () =>
  await db
    .prepare('SELECT * FROM users ORDER BY created_at DESC')
    .all<M.User>()
    .then(helper.get_results)
)

export const getUser = query(v.number(), async (id) =>
  await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(id)
    .first<M.User>()
    .then(helper.throw_if_nil(404, 'The requested User could not be found'))
)

export const createUser = form(
  s.UserCreateForm,
	async (user) =>
    await db
      .prepare('INSERT INTO users (username, password, display_name) VALUES (?, ?, ?)')
      .bind(user.username, user.password, user.display_name)
      .run<M.User>()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/users'))
);

export const updateUser = form(
  s.UserUpdateForm,
	async (user) =>
    await db
      .prepare('UPDATE users SET username = ?, password = ?, display_name = ? WHERE id = ?')
      .bind(user.username, user.password, user.display_name, user.id)
      .run()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/users'))
);

export const deleteUser = command(
  v.number(),
  async (id) =>
    await db
      .prepare('DELETE FROM users WHERE id = ?')
      .bind(id)
      .run<M.User>()
      .then(helper.throw_if_fail(500, `Error delete user(${id})`))
);

// 
// --- Task Remote Function ---
// 

export const getTasks = query(async () =>
  await db
    .prepare('SELECT * FROM tasks ORDER BY created_at DESC')
    .all<M.Task>()
    .then(helper.get_results)
)

export const getTask = query(v.number(), async (id) =>
  await db
    .prepare('SELECT * FROM tasks WHERE id = ?')
    .bind(id)
    .first<M.Task>()
    .then(helper.throw_if_nil(404, 'The requested Task could not be found'))
)

export const createTask = form(
  s.TaskCreateForm,
	async (task) =>
    await db
      .prepare('INSERT INTO tasks (slug, title, content) VALUES (?, ?, ?)')
      .bind(task.slug, task.title, task.content)
      .run<M.Task>()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/tasks'))
);

export const updateTask = form(
  s.TaskUpdateForm,
	async (task) =>
    await db
      .prepare('UPDATE tasks SET slug = ?, title = ?, content = ? WHERE id = ?')
      .bind(task.slug, task.title, task.content, task.id)
      .run()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/tasks'))
);

export const deleteTask = command(
  v.number(),
  async (id) =>
    await db
      .prepare('DELETE FROM tasks WHERE id = ?')
      .bind(id)
      .run<M.Task>()
      .then(helper.throw_if_fail(500, `Error delete task(${id})`))
);

// 
// --- Submission Remote Function ---
// 

export const getSubmissions = query(async () =>
  await db
    .prepare('SELECT * FROM submissions ORDER BY created_at DESC')
    .all<M.Submission>()
    .then(helper.get_results)
)

export const getSubmission = query(v.number(), async (id) =>
  await db
    .prepare('SELECT * FROM submissions WHERE id = ?')
    .bind(id)
    .first<M.Submission>()
    .then(helper.throw_if_nil(404, 'The requested Submission could not be found'))
)

export const createSubmission = form(
  s.SubmissionCreateForm,
	async (submission) =>
    await db
      .prepare('INSERT INTO submissions (user_id, task_id, code, lang, result, detail) VALUES (?, ?, ?)')
      .bind(submission.user_id, submission.task_id, submission.code, submission.lang, submission.result, submission.detail)
      .run<M.Submission>()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/submissions'))
);

export const updateSubmission = form(
  s.SubmissionUpdateForm,
	async (submission) =>
    await db
      .prepare('UPDATE submissions SET user_id = ?, task_id = ?, code = ?, lang = ?, result = ?, detail = ? WHERE id = ?')
      .bind(submission.user_id, submission.task_id, submission.code, submission.lang, submission.result, submission.detail, submission.id)
      .run()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/submissions'))
);

export const deleteSubmission = command(
  v.number(),
  async (id) =>
    await db
      .prepare('DELETE FROM submissions WHERE id = ?')
      .bind(id)
      .run<M.Submission>()
      .then(helper.throw_if_fail(500, `Error delete submission(${id})`))
);
