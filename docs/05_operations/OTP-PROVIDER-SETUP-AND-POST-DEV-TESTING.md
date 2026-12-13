# OTP Provider Setup and Post-Development Testing

**Status:** Pending real provider accounts and credentials  
**Scope:** HopStay email OTP through Amazon SES SMTP and phone OTP through 2Factor  
**Purpose:** Record the provider registrations, configuration, integration checks, and delivery tests to complete after product development.

Do not add real credentials to this repository, `.env.example`, source control, or chat. Configure them as deployment environment secrets or in the deployment platform's secret manager. The `.env.example` values are placeholders only.

## 1. Amazon SES email OTP

### Provider setup to complete

1. Select the AWS account and AWS region that will send production email. Keep SES and its SMTP endpoint in the same region.
2. In Amazon SES, verify the sending domain (recommended) or the exact sender email address.
3. If verifying a domain, publish the SES-provided DNS records. Configure DKIM and align SPF/DMARC with the domain's existing mail policy.
4. Request production access for the selected SES region if the account is still in the SES sandbox. Confirm the production sending quota and rate are suitable for the launch.
5. Create SES SMTP credentials for the selected region. SES SMTP credentials are not the same as AWS access keys or IAM credentials.
6. Confirm the sender address used by the application is verified and permitted to send from that SES identity.

### Application configuration

Set these deployment secrets/configuration values:

| Variable | Required value |
|---|---|
| `OTP_EMAIL_PROVIDER` | `ses-smtp` |
| `SES_SMTP_HOST` | SES SMTP endpoint for the selected region, such as `email-smtp.<region>.amazonaws.com` |
| `SES_SMTP_PORT` | `587` (STARTTLS) |
| `SES_SMTP_USERNAME` | SES SMTP username |
| `SES_SMTP_PASSWORD` | SES SMTP password |
| `OTP_EMAIL_FROM` | Verified sender address, for example `no-reply@<verified-domain>` |

The existing application sends mail through Spring Boot `JavaMailSender`; no AWS SDK credentials are needed for SMTP delivery. Verify that SMTP transport uses STARTTLS and that outbound network policy permits the configured port.

## 2. 2Factor phone OTP

### Provider setup to complete

1. Create or access the 2Factor account intended for HopStay and complete any required account/business verification and billing setup.
2. Obtain the API key from the 2Factor account dashboard. Confirm API access and the account's permitted SMS route.
3. Register/approve the HopStay sender identity and OTP message template through the provider's required Indian DLT workflow. Obtain the approved sender ID and exact template name.
4. Ensure the approved message text contains the OTP substitution expected by the provider template (`VAR1` in the current adapter), and that the registered template and sender are enabled for the intended route.
5. Check the current 2Factor account/API documentation for the correct endpoint, request fields, response success format, and any restrictions for the account. The implementation currently calls the 2Factor transactional SMS endpoint using `From`, `To`, `TemplateName`, and `VAR1`; reconcile any account-specific/provider API changes before live sending.

### Application configuration

Set these deployment secrets/configuration values:

| Variable | Required value |
|---|---|
| `OTP_PHONE_PROVIDER` | `2factor` |
| `TWOFACTOR_BASE_URL` | `https://2factor.in` unless the provider specifies another official HTTPS base URL |
| `TWOFACTOR_API_KEY` | 2Factor API key |
| `TWOFACTOR_SENDER_ID` | Approved HopStay sender ID |
| `TWOFACTOR_OTP_TEMPLATE` | Exact approved template name |
| `TWOFACTOR_CONNECT_TIMEOUT_MS` | Connection timeout; current example is `3000` |
| `TWOFACTOR_READ_TIMEOUT_MS` | Response timeout; current example is `5000` |

Do not put the API key in a URL manually when testing or share it in logs. The application uses the configured provider adapter and sanitizes provider errors.

## 3. Application behavior already implemented

The current OTP implementation is intended to provide:

- Separate email and phone delivery: each request chooses one channel; it does not send on both.
- Six-digit cryptographically generated codes, stored as keyed digests rather than plaintext.
- Five-minute expiry, up to five verification attempts, and a 60-second resend cooldown.
- Per-target and per-IP request limits.
- Single-use verification and invalidation of prior active challenges when a replacement is issued.
- Indian mobile number validation for the phone channel.
- Generic delivery failure responses; logs must not contain OTPs, API keys, SMTP credentials, or message bodies.
- HopStay-only email branding and SMS provider configuration.

Review the current implementation and `docs/03_api/API-DOCUMENTATION.md` if these behaviors change before provider testing.

## 4. Post-development integration and test checklist

Run these checks only after the application is ready for provider testing and real credentials have been securely configured:

### Configuration and safety

- [ ] Confirm deployed environment variables resolve correctly without printing their values.
- [ ] Confirm SES region, SMTP endpoint, verified sender, 2Factor sender ID, and template are the intended production/test identities.
- [ ] Confirm secrets are stored only in the deployment secret manager/environment and are absent from logs, test reports, screenshots, and Git history.
- [ ] Confirm the deployment can reach the SES SMTP endpoint and 2Factor HTTPS API.

### Automated checks

- [ ] Run `mvn -B -f backend/pom.xml verify`.
- [ ] Run the production-profile application/context check with the deployment's non-secret configuration shape.
- [ ] Confirm tests cover email and phone independently, hash-only OTP persistence, expiry, attempt lockout, cooldown, target/IP limits, delivery failures, and OTP reuse prevention.
- [ ] Confirm tests do not require live provider credentials and never emit test OTP values in captured logs.

### Controlled live delivery

- [ ] Send one email OTP to an authorized test mailbox. Check delivery, sender identity, subject, responsive HTML/plain-text content, expiry wording, and spam/junk placement.
- [ ] Send one SMS OTP to an authorized Indian test handset. Check delivery, sender ID, approved template rendering, and correct OTP substitution.
- [ ] Verify each code successfully, then confirm the same challenge cannot be reused.
- [ ] Confirm requesting one channel does not send through the other channel.
- [ ] Confirm provider failure/timeout returns a generic service-unavailable response and leaves the failed challenge unusable.
- [ ] Check application/provider logs and database records for accidental OTP, credential, or full message-content exposure.
- [ ] Record provider message IDs/statuses and observed delivery outcomes without recording OTPs or credentials.

Use low-volume, authorized test recipients and stay within the provider account's approved route, quota, and test/production restrictions. Do not run load tests against provider APIs without explicit approval and an agreed test plan.

## 5. Handoff items when provider details are available

Provide the values through the agreed secure secrets channel, not in source files or a regular chat:

- SES region, SMTP host/port, SMTP username/password, and verified sender address.
- Confirmation of SES production access for the selected region.
- 2Factor API key, approved sender ID, exact template name, and confirmation of approved template substitution/route.
- The intended environment (development/staging/production) and authorized test email/phone recipients.

Once these are configured, compare the account's current provider specifications with the adapters, make any required provider-specific adjustments, then run automated checks and the controlled live-delivery checklist above.
