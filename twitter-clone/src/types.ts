export type UserId = string | number;

export interface User {
  id: UserId;
  name: string;
  email: string;
}

export interface Tweet {
  id: UserId;
  author_id: UserId;
  text: string;
}
