import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const user = { id: 'john', name: 'John Smith', email: 'john@example.com', password: 'demo-password' };
const response = (data: unknown, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 500, json: async () => data } as Response);
let fetchMock: jest.Mock;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/login');
  fetchMock = jest.fn();
  global.fetch = fetchMock;
});

test('validates touched fields and distinguishes incorrect credentials from server errors', async () => {
  fetchMock.mockReturnValueOnce(response([])).mockReturnValueOnce(response(null, false));
  render(<App />);
  const email = screen.getByLabelText('Email');
  fireEvent.blur(email);
  expect(screen.getByText('Invalid email')).toBeInTheDocument();
  userEvent.type(email, 'john@example.com');
  userEvent.type(screen.getByLabelText('Password'), 'demo-password');
  userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  expect(fetchMock.mock.calls[0][0]).toContain('email=john%40example.com&password=demo-password');
  userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
});

test('registers with a 201 response, stores public data and restores the session', async () => {
  window.history.replaceState({}, '', '/signup');
  fetchMock.mockImplementation((url: string, options?: RequestInit) => {
    if (url.endsWith('/users') && options?.method === 'POST') {
      return Promise.resolve({ ok: true, status: 201, json: async () => user } as Response);
    }
    return response(url.endsWith('/tweets') ? [] : [user]);
  });
  const { unmount } = render(<App />);
  userEvent.type(screen.getByLabelText('Full name'), user.name);
  userEvent.type(screen.getByLabelText('Email'), user.email);
  userEvent.type(screen.getByLabelText('Password'), user.password);
  userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  await screen.findByText('No tweets yet.');
  expect(JSON.parse(localStorage.getItem('twitter-clone-user')!)).toEqual({ id: user.id, name: user.name, email: user.email });
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: user.name, email: user.email, password: user.password });
  unmount();
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  expect(localStorage.getItem('twitter-clone-user')).toBeNull();
});

test('creates a tweet with the author ID, reloads the list and sanitizes HTML', async () => {
  localStorage.setItem('twitter-clone-user', JSON.stringify({ id: user.id, name: user.name, email: user.email }));
  let created = false;
  fetchMock.mockImplementation((url: string, options?: RequestInit) => {
    if (options?.method === 'POST') { created = true; return response({}); }
    if (url.endsWith('/users')) return response([user]);
    return response(created ? [{ id: 1, author_id: user.id, text: '<strong>Hi</strong><img src=x onerror=alert(1)><script>alert(1)</script>' }] : []);
  });
  render(<App />);
  await screen.findByText('No tweets yet.');
  const input = screen.getByLabelText("What's happening?");
  userEvent.click(screen.getByRole('button', { name: 'Tweet' }));
  expect(screen.getByText('Invalid tweet text')).toBeInTheDocument();
  fireEvent.change(input, { target: { value: 'x'.repeat(141) } });
  expect(screen.getByText('Invalid tweet text')).toBeInTheDocument();
  fireEvent.change(input, { target: { value: '<strong>Hi</strong>' } });
  userEvent.click(screen.getByRole('button', { name: 'Tweet' }));
  const tweet = await screen.findByText('Hi');
  expect(tweet.tagName).toBe('STRONG');
  const list = screen.getByRole('list');
  expect(within(list).getByText('John Smith')).toBeInTheDocument();
  expect(list.querySelector('img, script')).toBeNull();
  const post = fetchMock.mock.calls.find((call: any[]) => call[1]?.method === 'POST');
  expect(JSON.parse(post[1].body)).toEqual({ author_id: user.id, text: '<strong>Hi</strong>' });
  await waitFor(() => expect(fetchMock.mock.calls.filter((call: any[]) => call[0].endsWith('/tweets') && !call[1]).length).toBe(2));
});
