# Email verification

BillFlow still uses its own password. Users **never** enter their Google account password. At registration and at each new password sign-in, the app sends a six-digit email code. A new account or session is created only after a correct code. Existing accounts, passwords and store data stay intact; an existing session can continue until its normal expiration, and its next sign-in uses OTP.

**Forgot password:** From sign-in, request a reset code using the account email. Enter that code plus the new password twice. The reset code cannot be used to sign in, and a successful reset does not sign you in automatically. Existing sessions and older outstanding sign-in challenges stop working; users should then sign in with the new password and a fresh sign-in OTP. Unknown account requests return the same generic message without delivering mail.

## Configure before deploying

1. In [Resend](https://resend.com/docs/dashboard/domains/introduction), verify a sender domain you control. Use an isolated sending subdomain if you already use the root domain for mail. Do not replace your existing root mail DNS records.
2. Generate a separate secret in **PowerShell or your VS Code terminal, in the BillFlow backend folder** (no admin needed):

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Put the output in `OTP_SECRET`, a Resend sending API key in `RESEND_API_KEY`, and an address such as `BillFlow <verify@your-verified-domain.example>` in `OTP_FROM_EMAIL`. Set them only in **backend/.env** for local development or in the hosting service's **Environment** settings. Never place them in GitHub, the frontend, or a chat. Keep the existing MongoDB, session secret and client URL settings.
4. Run backend and frontend together from this branch. Verify delivery to a test mailbox, successful sign-up, then sign out and verify sign-in before promoting this branch. Deploy both together: the request and response formats changed.

[Resend uses HTTPS](https://resend.com/docs/api-reference/emails/send-email), so the implementation does not depend on SMTP ports that [Render's Free web services block](https://render.com/docs/free). The production provider and verified sender are not configured by this branch. If mail settings are absent or delivery is rejected, auth fails closed; there is no bypass or log-to-console mode.

Codes expire in 10 minutes and have five failed guesses per code, a one-minute resend cooldown per email and the existing per-IP authentication rate limit. Resending replaces the prior code. Codes are hashed with a server secret, single-use, and never put in API responses or logs. MongoDB automatically clears pending credentials. Existing sessions are not revoked on rollout.

## Automated integration test

With an isolated local MongoDB instance running, run in the **BillFlow backend** terminal:

```powershell
$env:BILLFLOW_TEST_MONGO_URI = "mongodb://127.0.0.1:27017"
node --test tests/emailOtp.test.js
```

This uses a temporary database and stubs the external HTTPS provider; it never sends real email.
