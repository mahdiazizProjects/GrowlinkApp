# Google and Apple sign-in

GrowLink's website and phone app both show **Continue with Google** and **Continue with Apple**.
The buttons work once the backend is deployed with the providers switched on. Until then they
are shown dimmed with a short note, and email sign-in keeps working.

Sign-in runs through Amazon Cognito's hosted sign-in ("OAuth"). The app opens Google or Apple,
the person agrees, and Cognito sends them back to:

| Where | Return address (callback) | After sign-out |
|---|---|---|
| Website, local | `http://localhost:5173/auth` | `http://localhost:5173/` |
| Website, live | `<each WEB_APP_URLS entry>/auth` | `<each WEB_APP_URLS entry>/` |
| Phone app | `growlink://callback/` | `growlink://signout/` |

These come from `amplify/auth/resource.ts`; nothing else needs editing in code.

## 1. Google

1. In Google Cloud Console, open **APIs & Services → OAuth consent screen**, choose *External*,
   and fill in the app name, support email, and your privacy-policy link.
2. Open **Credentials → Create credentials → OAuth client ID**, type **Web application**.
3. Under **Authorised JavaScript origins**, add your Cognito domain, for example
   `https://<prefix>.auth.<region>.amazoncognito.com`.
4. Under **Authorised redirect URIs**, add
   `https://<prefix>.auth.<region>.amazoncognito.com/oauth2/idpresponse`.
   (The Cognito domain appears in `amplify_outputs.json` under `auth.oauth.domain` after the
   first deploy with a provider switched on.)
5. Keep the **Client ID** and **Client secret** for step 3 below.

## 2. Apple (needs a paid Apple Developer account)

1. In Apple Developer → **Certificates, IDs & Profiles**, create an **App ID** with
   *Sign in with Apple* enabled (for `app.growlink.mobile`).
2. Create a **Services ID** (this is the client ID, e.g. `app.growlink.signin`), enable
   *Sign in with Apple*, and set:
   - Domains: `<prefix>.auth.<region>.amazoncognito.com`
   - Return URL: `https://<prefix>.auth.<region>.amazoncognito.com/oauth2/idpresponse`
3. Create a **Key** with *Sign in with Apple* enabled. Download the `.p8` file (it can be
   downloaded once only) and note the **Key ID**.
4. Note your **Team ID** (top right of the developer portal).

## 3. Store the secrets and switch the providers on

Secrets never go in the repository.

**Personal sandbox (developer testing):**

```bash
npx ampx sandbox secret set GOOGLE_CLIENT_ID
npx ampx sandbox secret set GOOGLE_CLIENT_SECRET
npx ampx sandbox secret set SIWA_CLIENT_ID      # Apple Services ID
npx ampx sandbox secret set SIWA_KEY_ID
npx ampx sandbox secret set SIWA_PRIVATE_KEY    # paste the whole .p8 contents
npx ampx sandbox secret set SIWA_TEAM_ID
ENABLE_GOOGLE_SIGN_IN=true ENABLE_APPLE_SIGN_IN=true npx ampx sandbox
```

**Branch deploys (Amplify Hosting):** add the same six names under the app's **Secrets**, and
these build environment variables:

| Variable | Example |
|---|---|
| `ENABLE_GOOGLE_SIGN_IN` | `true` |
| `ENABLE_APPLE_SIGN_IN` | `true` (leave unset until Apple is ready) |
| `WEB_APP_URLS` | `https://main.d123abc.amplifyapp.com,https://growlink.app` |

Each provider can be switched on independently. Redeploy, then copy the new
`amplify_outputs.json` to the repository root (the phone app reads it at build time) and
rebuild the app.

## Good to know

- **Same email, two sign-in methods.** Someone who signed up with email and password and later
  uses Google with the same address gets a second, separate account. Linking them needs a
  Cognito *pre sign-up* function; this is a planned follow-up.
- **New accounts from Google/Apple** that started from *Create account* go to the role
  setup page on the website. On the phone, Home shows a "Complete your profile" card that
  opens profile editing, where the role is chosen.
- **Apple "Hide my email"** gives a relay address. GrowLink treats it like any other email.
- **App Store rule.** An iPhone app that offers Google sign-in must also offer Sign in with
  Apple, so switch Apple on before submitting the iOS build.
- **Phone app needs a rebuild** after `amplify_outputs.json` changes; the providers are read
  from it at build time.
