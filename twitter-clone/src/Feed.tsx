import React, { FormEvent, useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import { createTweet, getTweets, getUsers } from './api';
import { Tweet, User } from './types';

interface FeedProps {
  user: User;
  onLogout: () => void;
}

// Tweets may contain simple formatting, but no attributes or active content.
const sanitizeTweet = (text: string) => DOMPurify.sanitize(text, {
  ALLOWED_TAGS: ['strong', 'b', 'em', 'i', 'u', 's', 'code', 'pre', 'blockquote', 'p', 'br', 'ul', 'ol', 'li'],
  ALLOWED_ATTR: [],
});

export function Feed({ user, onLogout }: FeedProps) {
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const invalidText = text.length === 0 || text.length > 140;

  useEffect(() => {
    let active = true;
    Promise.all([getTweets(), getUsers()])
      .then(([loadedTweets, loadedUsers]) => {
        if (active) {
          setTweets(loadedTweets);
          setUsers(loadedUsers);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (invalidText || submitting) return;

    setSubmitting(true);
    setSubmitError(false);
    try {
      await createTweet(user.id, text);
    } catch {
      setSubmitError(true);
      setSubmitting(false);
      return;
    }

    setText('');
    setTouched(false);
    setLoading(true);
    setLoadError(false);
    try {
      const [loadedTweets, loadedUsers] = await Promise.all([getTweets(), getUsers()]);
      setTweets(loadedTweets);
      setUsers(loadedUsers);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  }

  return (
    <div className="feed-page">
      <header className="feed-header">
        <div className="feed-header-inner">
          <a className="brand" href="/tweets">Another Twitter Clone</a>
          <div className="feed-account">
            <span className="account-name">{user.name}</span>
            <button className="logout-button" type="button" onClick={onLogout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="feed-main">
        <h1>Home</h1>
        <form className="tweet-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="tweet-text">What's happening?</label>
          <textarea
            id="tweet-text"
            className={`tweet-input${touched && invalidText ? ' invalid' : ''}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={touched && invalidText}
            aria-describedby={touched && invalidText ? 'tweet-error' : undefined}
            rows={3}
          />
          {touched && invalidText && <p id="tweet-error" className="field-error">Invalid tweet text</p>}
          {submitError && <p className="status-message" role="alert">Something went wrong</p>}
          <div className="tweet-form-footer">
            <span className="character-count">{text.length}/140</span>
            <button className="primary-button" type="submit" disabled={submitting || loading}>Tweet</button>
          </div>
        </form>
        {loading && <p className="status-message" role="status">Loading tweets...</p>}
        {loadError && <p className="status-message" role="alert">Something went wrong</p>}
        {!loading && !loadError && tweets.length === 0 && <p className="status-message">No tweets yet.</p>}
        <ul className="tweet-list">
          {tweets.map((tweet) => {
            const author = users.find((candidate) => candidate.id === tweet.author_id);
            const authorName = author?.name || 'Unknown author';
            return (
              <li className="tweet-card" key={tweet.id}>
                <div className="avatar" aria-hidden="true">{authorName.charAt(0).toUpperCase()}</div>
                <div className="tweet-content">
                  <p className="tweet-author">{authorName}</p>
                  <div className="tweet-text" dangerouslySetInnerHTML={{ __html: sanitizeTweet(tweet.text) }} />
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
