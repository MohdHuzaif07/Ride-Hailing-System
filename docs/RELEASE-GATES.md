# Release gates — not production approved

This branch is a security baseline, not a launch-ready product. Do not rely on it for emergency response.

- Verify REST and Socket.IO authentication, authorization, token expiry, blocked-user revocation, OTP secrecy and rate limits.
- Provision administrators through a restricted offline process; review existing admin accounts.
- Test concurrent acceptance, cancellation, completion, feedback and payment. Add database transactions, idempotency, and busy-driver exclusion.
- Replace simulated SMS and electronic payments with real providers, signed webhooks, verified delivery receipts, retries, and honest UI states.
- Validate location accuracy and freshness, emergency response procedures and human review of driver complaints.
- Implement account deletion, privacy notices, data minimization, retention, consent, incident response, and backup recovery.
- Package Android, test physical devices and background location behavior, complete Play Console requirements and obtain applicable transport/legal approvals.
- Do not publish proprietary invention details until patent counsel reviews disclosure history.
