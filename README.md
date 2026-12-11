Fable — AI Character Platform

Fable is an AI-powered character platform where users can discover characters, create their own, and have immersive conversations with AI personalities.

Live Website: "https://fable-verse.vercel.app" (https://fable-verse.vercel.app)

---

Features

- Character Discovery — Browse and discover AI characters through categories, trending content, and search.
- AI Conversations — Chat with characters powered by Google Gemini.
- Character Creation — Create custom characters with names, descriptions, personalities, speaking styles, and visual appearances.
- Character Management — Edit and manage your own characters.
- AI Image Generation — Generate character images using Cloudflare Workers AI.
- Character Gallery — Explore character-related visual content.
- Groups — Browse and interact with character groups.
- User Profiles — Manage your profile and personal information.
- Settings — Configure account and application preferences.
- Authentication — Secure user authentication powered by Supabase.

Tech Stack

Technology| Purpose
Next.js 16| Full-stack React framework
React 19| User interface
TypeScript| Type safety
Tailwind CSS 4| Styling
Supabase| Authentication, database and backend services
PostgreSQL| Relational database
Google Gemini| AI text generation and conversations
Cloudflare Workers AI| AI image generation
Vercel| Deployment and hosting
Lucide React| Icons

Getting Started

Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git

You will also need accounts and API credentials for Supabase, Google AI Studio (Gemini), and Cloudflare.

1. Clone the Repository

git clone https://github.com/mehmoodulhaqq/Fable.git
cd Fable

2. Install Dependencies

npm install

3. Configure Environment Variables

Create a ".env.local" file in the project root.

Add the following variables:

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Cloudflare Workers AI
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell

# Google Gemini
GEMINI_API_KEY=
GEMINI_PRIMARY_MODEL=gemini-3.8-flash
GEMINI_BACKUP_MODEL_1=gemini-3.5-flash-lite
GEMINI_BACKUP_MODEL_2=gemini-3.1-flash-lite

# AI Fallback
AI_ENABLE_FALLBACK=true

Replace the empty values with your own credentials.

Important: Never expose "SUPABASE_SERVICE_ROLE_KEY", "CLOUDFLARE_API_TOKEN", or "GEMINI_API_KEY" in client-side code or commit real credentials to Git.

4. Set Up the Database

Configure your Supabase project and apply the SQL migrations located in:

supabase/migrations/

Make sure your Supabase project is configured with the required authentication and database settings.

5. Run the Development Server

npm run dev

Open "http://localhost:3000" (http://localhost:3000) in your browser.

Available Scripts

Command| Description
"npm run dev"| Start the development server
"npm run build"| Create a production build
"npm run start"| Start the production server
"npm run lint"| Run ESLint

Project Structure

Fable/
├── public/                 # Static assets
├── src/
│   ├── app/                # Next.js routes and API endpoints
│   ├── components/         # Reusable UI components
│   ├── features/           # Feature-specific modules
│   │   ├── auth/
│   │   ├── characters/
│   │   ├── conversations/
│   │   ├── discovery/
│   │   ├── gallery/
│   │   ├── groups/
│   │   ├── profile/
│   │   └── settings/
│   ├── lib/                # Shared utilities and configuration
│   └── server/             # Server-side services
├── supabase/
│   └── migrations/         # Database migrations
├── tests/                  # Tests
├── .env.example            # Environment variable template
├── package.json
└── README.md

Deployment

Fable is deployed on "Vercel" (https://vercel.com/).

Production URL: "https://fable-verse.vercel.app" (https://fable-verse.vercel.app)

To deploy your own instance:

1. Fork or import the repository into Vercel.
2. Configure the required environment variables in Vercel project settings.
3. Ensure your Supabase database and migrations are configured.
4. Deploy the application.

For more information, see the "Next.js deployment documentation" (https://nextjs.org/docs/app/building-your-application/deploying).

---

Author

Mehmood Ul Haq

GitHub: "@mehmoodulhaqq" (https://github.com/mehmoodulhaqq)

---

Built with Next.js, Supabase, and AI.
