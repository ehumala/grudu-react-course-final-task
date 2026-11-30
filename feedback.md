# Feedback on the Another Twitter Clone Assignment

## Discrepancies and ambiguities

1. **Login by email and password is not fully specified.** The requirements say that the login form accepts an email and password, but the Authentication section suggests looking up a user by username with `GET /users/{username}` and does not explain how to check the password. The original `db.json` did not contain passwords. Fictional passwords were added for this project, and users are looked up by matching both email and password.
2. **The API examples use a different port.** The instructions say to run JSON Server on port `3001`, but the login and signup examples use port `3000`. This project uses port `3001` for JSON Server.
3. **The expected response for an unsuccessful login does not match JSON Server behavior.** The assignment describes a `404` response for invalid credentials. A JSON Server filter query by email and password returns `200` with an empty array when there is no match. In this project, an empty array means the credentials are invalid and displays `Invalid email or password`.
4. **The successful signup status is ambiguous.** The README treats `200` as a successful response to `POST /users`. The [JSON Server documentation](https://github.com/typicode/json-server) specifies `201 Created`; this project uses JSON Server `^0.17.4`. Any successful `2xx` response (`response.ok`) is accepted.
5. **Allowed HTML formatting is not specified.** Tweets allow basic formatting tags, paragraphs, line breaks, and lists. Attributes and active content are removed when the tweet is displayed.
