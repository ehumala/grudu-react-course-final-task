import { Tweet, User, UserId } from './types';

const API_BASE_URL = 'http://localhost:3001';

interface UserRecord extends User {
  password: string;
}

function publicUser(user: UserRecord): User {
  return { id: user.id, name: user.name, email: user.email };
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return response;
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<User | null> {
  const params = new URLSearchParams({ email, password });
  const response = await request(`/users?${params.toString()}`);
  const users = (await response.json()) as UserRecord[];
  return users[0] ? publicUser(users[0]) : null;
}

export async function registerUser(email: string, password: string, name: string): Promise<User> {
  const response = await request('/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
  });
  return publicUser((await response.json()) as UserRecord);
}

export async function getUsers(): Promise<User[]> {
  const response = await request('/users');
  return ((await response.json()) as UserRecord[]).map(publicUser);
}

export async function getTweets(): Promise<Tweet[]> {
  const response = await request('/tweets');
  return (await response.json()) as Tweet[];
}

export async function createTweet(authorId: UserId, text: string): Promise<void> {
  await request('/tweets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author_id: authorId, text }),
  });
}
