
# Fable

### AI characters with a story.

Fable is an AI character platform where users can discover original characters, create their own, and have AI-powered conversations with them.

**Live Website:** https://fable-verse.vercel.app

---

## Features

- **Discover Characters** — Explore characters and browse by category.
- **AI Conversations** — Chat with characters powered by Google Gemini.
- **Create Characters** — Define custom characters, personalities, and speaking styles.
- **Character Management** — Edit and manage your created characters.
- **AI Image Generation** — Generate character artwork.
- **Character Gallery** — Browse character images.
- **Groups** — Organize and explore character groups.
- **User Profiles** — Manage your account and profile.
- **Authentication** — Secure user authentication.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack React framework |
| React 19 | UI library |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Supabase | Backend, database and authentication |
| PostgreSQL | Relational database |
| Google Gemini | AI text generation |
| Cloudflare Workers AI | AI image generation |
| Vercel | Deployment |
| Lucide React | Icons |

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/mehmoodulhaqq/Fable.git
cd Fable
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the root directory.

Use `.env.example` as your reference and configure the required credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=

CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell

GEMINI_API_KEY=
GEMINI_PRIMARY_MODEL=gemini-3.8-flash
GEMINI_BACKUP_MODEL_1=gemini-3.5-flash-lite
GEMINI_BACKUP_MODEL_2=gemini-3.1-flash-lite

AI_ENABLE_FALLBACK=true
```

Keep server-only credentials private. Never commit your real `.env.local` file.

### 4. Set up the database

Configure your Supabase project and apply the SQL migrations located in the `supabase/migrations` directory.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

---

## Project Structure

```text
Fable/
├── public/
│   └── brand/
├── src/
│   ├── app/
│   │   ├── (app)/
│   │   ├── api/
│   │   ├── onboarding/
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   ├── features/
│   │   ├── auth/
│   │   ├── characters/
│   │   ├── conversations/
│   │   ├── discovery/
│   │   ├── gallery/
│   │   ├── groups/
│   │   ├── profile/
│   │   └── settings/
│   └── lib/
├── supabase/
│   └── migrations/
├── tests/
├── .env.example
├── package.json
└── README.md
```

---

## Deployment

Fable is deployed on Vercel.

**Production URL:** https://fable-verse.vercel.app

---

## Author

**Mehmood Ul Haq**

GitHub: [@mehmoodulhaqq](https://github.com/mehmoodulhaqq)

---

<p align="center">
  Built with Next.js, Supabase, and Google Gemini.
</p>
