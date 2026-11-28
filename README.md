# Aniha — Private Couple Chat

A private, browser-based chat website for two people. It is a website (not a native mobile app) and can be hosted on GitHub Pages. Supabase provides authentication, database storage and realtime updates.

## Included
- Shared secret-code login (the code is the password of one Supabase Auth account)
- Text chat and persistent chat history
- Emoji shortcut and heart reactions
- Seen status
- Typing indicator and online presence
- Reply to messages
- Delete messages
- Dark mode
- Responsive layout for desktop and mobile browsers

## Important security note
Both people use the same Supabase account as requested. That means the database sees one account, not two independently authenticated people. The sender label (Anik/Maliha) is selected in the browser and is not cryptographic proof of identity. Anyone who knows the shared code can access the chat. Use a long, unique secret code and do not share it elsewhere.

This starter stores messages in Supabase. It does **not** implement end-to-end encryption, file uploads, push notifications, or account recovery. Do not use it for highly sensitive information.

## 1. Create the Supabase backend
1. Create a project at https://supabase.com/.
2. In **Authentication → Providers → Email**, enable Email provider. For this shared-account setup, disable email confirmation if prompted.
3. In **Authentication → Users**, create one user:
   - Email: `aniha-private@example.com`
   - Password: choose your own long shared secret code. This is the code both of you will type on the website.
4. Open **SQL Editor**, paste and run `supabase/schema.sql`.
5. In **Project Settings → API**, copy the Project URL and the `anon` / publishable key.

If you change the shared email, also update it in both `config.js` and the SQL policies before using the site.

## 2. Configure the website
Edit `config.js`:
- `SUPABASE_URL`: your Supabase Project URL
- `SUPABASE_ANON_KEY`: your anon/publishable key

Never put a Supabase `service_role` key in this repository. The anon key is public by design; access is controlled by Auth and RLS.

## 3. Publish on GitHub Pages
1. Create a GitHub repository, for example `aniha-private-chat`.
2. Upload `index.html`, `style.css`, `app.js`, `config.js`, `README.md`, and the `supabase` folder.
3. Open repository **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main`, folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish. Open the URL shown there.

## 4. Use it
Open the same website on both devices. Enter the shared secret code. Choose `Anik` on your device and `Maliha` on the other device. Both can message in real time.

## Troubleshooting
- **Setup needed**: `config.js` still contains placeholder Supabase settings.
- **Invalid login**: the Auth user email/password must match the values described above.
- **No messages / permission error**: run `supabase/schema.sql`; confirm the logged-in email matches `aniha-private@example.com`.
- **Realtime doesn't update**: in Supabase Database → Publications, ensure `messages` is included in `supabase_realtime`.

## Future improvements
Separate Anik and Maliha accounts are more secure and provide verified sender identity. For a truly private conversation against the hosting/database provider, add audited end-to-end encryption before using it for sensitive messages.
