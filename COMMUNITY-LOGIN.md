# UWFL Floorum password login

Approved participants request a link with their participant number and registered email.
The random 256-bit link token is stored only as a SHA-256 hash, expires after 24 hours and
can be used once. Passwords are stored as scrypt hashes with individual random salts.
Sessions last 90 days. Existing number-and-email sessions are no longer accepted.

Apply `supabase/migrations/20261231_uwfl_community_passwords.sql` before deploying this code.
The migration adds tables, functions and a trigger; it does not rewrite existing records.
The trigger ends community sessions and invalidates outstanding links whenever a registration's
email, approval status or participant number changes. Changing the email keeps the password.

## Mail delivery

Activation and reset messages use the existing Google Apps Script in `netlify/lib/mail.js`.
Its previously documented contract only supports fixed templates, and its source is not in
this repository or readable through Drive. Add `scripts/mail/community-activation.gs` to that
same script and update the existing deployment. The script calls back to the UWFL server with
a single-use ticket, so the public Apps Script endpoint cannot be used to send arbitrary mail.
No new mail provider or hosting secret is required.

Until that extension is installed, `COMMUNITY_MAIL_READY` in `netlify/lib/community-mail.js`
remains false and no activation mail is sent. The temporary login described below is used during this period.

Live links open `https://unitedwoodfloorlayers.com/#floorum&activate=…`. Previously issued links using #people&activate=… also open Floorum.
Deploy previews use their own URL. Preview and local environments send activation mail only
to `unitedwoodfloorlayers@gmail.com`, because they share the production database.

## Install gate and limits

A member can set a password by opening the emailed link in a normal browser. The browser then
asks them to open the installed app and log in. The community itself remains available only
in the installed app.

Limits: 3 activation/reset emails per participant per hour, 10 email requests per IP per hour,
10 login attempts per account per 15 minutes, and 30 login attempts per IP per 15 minutes.

## Temporary login before activation mail is available

While COMMUNITY_MAIL_READY=false, approved members log in with their participant number and registered email address. The UI hides activation and password-reset requests. Members who have already created a password log in using that password.

Setting COMMUNITY_MAIL_READY=true and deploying switches both the server and the interface to password login. Number-and-email login is then disabled, and temporary email-based sessions end, so those members must activate their account by email.

## Introductions

Apply `supabase/migrations/20261231_uwfl_floorum_intro.sql` before deploying the introduction prompt.
See `scripts/mail/FLOORUM-PARTICIPANT-MAIL.md` for the wording to add to the external participant welcome email.

## Navigation

Floorum is at #floorum and the public participant list is at #participants. Older #people and #community links redirect to the public participant list.
