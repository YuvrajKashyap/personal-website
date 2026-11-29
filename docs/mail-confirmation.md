# Yuv Got Mail confirmation

The Kit embed submits the newsletter form as before. Each mounted form includes a random attempt ID in the Kit subscriber custom field `yk_mail_receipt`. A signed Kit delivery records when that attempt joins form 9783767 and when the same subscriber activates. Either event may arrive first. Duplicate event IDs are ignored. The database stores hashed receipts, subscriber IDs and event metadata. Email addresses and Kit confirmation URLs are excluded.

The confirmation email button first visits a minimal first-party page. It moves the receipt into an HttpOnly cookie on the device opening the email and continues to Kit's own confirmation link. The original success screen appears after Kit returns the browser to `/mail?confirmed=true` and both events match. The browser retries briefly if the webhook is delayed. The signup screen remains available on a direct visit, with a missing receipt, or with provider services unavailable. Receipts are accepted for seven days.

## Setup for a future rollout

1. Apply `supabase/migrations/20261129000000_mail_confirmation_events.sql` and configure the site's existing server-only Supabase service client.
2. In Kit, create a subscriber custom field with the key `yk_mail_receipt`. Keep double opt-in enabled for the Yuv Got Mail form and auto-confirm disabled.
3. Create a **signed webhook endpoint** at `https://yuvrajkashyap.com/api/mail/kit`. Select `subscriber.subscribed_to_form` and `subscriber.activated`. Save its signing secret as the server-only environment variable `KIT_WEBHOOK_SECRET`.
4. Keep the after-confirming destination at `https://yuvrajkashyap.com/mail?confirmed=true`. In the confirmation email, set the confirmation button's link to the following personalized URL. The fragment keeps the original Kit link out of first-party URL logs.

   ```text
   https://yuvrajkashyap.com/mail/confirm#receipt={{ subscriber.yk_mail_receipt | url_encode }}&next={{ confirm_url | url_encode }}
   ```

5. Preview the rendered email with a test subscriber. Confirm both variables expand, Kit preserves the fragment through any click tracking, and the decoded destination uses the account's genuine Kit confirmation host. The handoff accepts HTTPS links to app.kit.com, app.convertkit.com and yuv-got-mail.kit.com. Verify one real double opt-in and a fresh-browser visit to the plain return URL before announcing the change. Old emails with the previous button still confirm with Kit but do not establish a website receipt.

Kit documents [confirmation email settings](https://help.kit.com/en/articles/2502655-the-confirmation-email), [Liquid in links](https://help.kit.com/en/articles/2502501-advanced-email-personalization-with-liquid), [signed deliveries](https://developers.kit.com/webhooks/verifying-signatures) and [subscriber events](https://developers.kit.com/webhooks/event-types).
