# Architecture

```text
Mobile/Desktop Browser
  | REST (JSON, Bearer JWT)             | WebSocket /ws?matchId&since
  v                                     v
Express API ---------------------- WebSocket hub (ws)
  | auth / match / balls / chat / AI       | fan-out by matchId
  v                                        |
SQLite file <--- simulator ----------------+
  users, matches, balls(seq), predictions, chat
```

## Data model
- `users`: password hash and server-owned `fan` / `admin` role.
- `matches`: match identity and teams.
- `balls`: immutable delivery event with unique `(match_id, seq)`; the sequence is the replay cursor.
- `predictions`: unique `(match_id,user_id,innings,over_no)`; bucket and awarded points.
- `chat`: persisted, attributed, rate-limited messages.

## Realtime and reconnect
A client opens `/ws?matchId=demo&since=<last-seen-seq>`. The server queries `seq > since ORDER BY seq`, sends the missed events, then subscribes the socket to live fan-out. Sequence uniqueness and ordering let clients ignore duplicates. A production deployment with multiple API instances should publish events through Redis Pub/Sub (or a durable stream) instead of the in-process WebSocket broadcast.

## Key trade-offs
- One Node service serves both static frontend and API to keep deployment simple and same-origin WebSockets straightforward.
- SQLite is the local source of truth; the WebSocket is a delivery channel, not storage.
- LLM calls are optional and fail open to deterministic fallback text so they never gate the live feed.
- The built-in simulator is for always-live demonstration only; replace it with a licensed provider adapter for real fixtures.
