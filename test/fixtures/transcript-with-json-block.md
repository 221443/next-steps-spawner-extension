Workflow completed successfully.

Natural next steps

- Wire the rider app to auth endpoints.

```next-steps-json
{
  "version": 1,
  "sourceSessionId": "session-123",
  "sourceAgent": "Delivery Coordinator",
  "generatedAt": "2026-04-03T12:00:00.000Z",
  "steps": [
    {
      "id": "wire-rider-auth",
      "title": "Wire rider app to auth endpoints",
      "agent": "Delivery Coordinator",
      "prompt": "Implement the next approved step: wire the rider app to the auth endpoints and validate changed scope.",
      "priority": 1,
      "tags": ["rider"],
      "files": ["apps/rider-mobile/**"]
    }
  ]
}
```