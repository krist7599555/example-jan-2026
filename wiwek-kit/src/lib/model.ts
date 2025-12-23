/**
* This File is Auto Generated from ./autocrud.ts Do Not Edit
**/

export interface User {
  id: number,
  username: string,
  password: string,
  display_name: string,
  created_at: number,
  updated_at: number
}
export interface Task {
  id: number,
  slug: string,
  title: string,
  content: string,
  created_at: number,
  updated_at: number
}
export interface Submission {
  id: number,
  user_id: number,
  task_id: number,
  code: string,
  lang: string,
  result: string,
  detail: string,
  created_at: number,
  updated_at: number
}