
import * as v from 'valibot';

export const UserSchema = v.object({
  id: v.number(),
  username: v.string(),
  password: v.string(),
  display_name: v.string(),
  created_at: v.number(),
  updated_at: v.number()
}) satisfies v.GenericSchema<App.User>
export const UserCreateForm = v.omit(UserSchema, ["id", "created_at", "updated_at"])
export const UserUpdateForm = v.omit(UserSchema, ["created_at", "updated_at"])
export type UserType = v.InferInput<typeof UserSchema>;

export const TaskSchema = v.object({
  id: v.number(),
  slug: v.string(),
  title: v.string(),
  content: v.string(),
  created_at: v.number(),
  updated_at: v.number()
}) satisfies v.GenericSchema<App.Task>
export const TaskCreateForm = v.omit(TaskSchema, ["id", "created_at", "updated_at"])
export const TaskUpdateForm = v.omit(TaskSchema, ["created_at", "updated_at"])
export type TaskType = v.InferInput<typeof TaskSchema>;

export const SubmissionSchema = v.object({
  id: v.number(),
  user_id: v.number(),
  task_id: v.number(),
  code: v.string(),
  lang: v.string(),
  result: v.string(),
  detail: v.string(),
  created_at: v.number(),
  updated_at: v.number()
}) satisfies v.GenericSchema<App.Submission>
export const SubmissionCreateForm = v.omit(SubmissionSchema, ["id", "created_at", "updated_at"])
export const SubmissionUpdateForm = v.omit(SubmissionSchema, ["created_at", "updated_at"])
export type SubmissionType = v.InferInput<typeof SubmissionSchema>;
