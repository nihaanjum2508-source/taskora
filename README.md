# Taskora

Taskora is a responsive real-time project management and team collaboration app built for the InternEzy Week 9 full-stack project.

## Technology

- React 19 and Vite
- JavaScript
- React Router DOM
- Lucide React
- Recharts
- Supabase Authentication
- Supabase PostgreSQL
- Supabase Realtime
- Supabase Storage
- Row Level Security

## Main features

- Login and registration
- Protected application routes
- Project create, edit, delete and details
- Project team invitations and roles
- Task create, edit, delete and assignment
- Drag-and-drop Kanban board
- Project chat with realtime updates
- Database notifications
- Private project file uploads and downloads
- Real project, task and workload analytics
- Profile management
- Responsive desktop, tablet and mobile layouts

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Supabase setup

1. Create a project on Supabase.
2. Open Supabase SQL Editor.
3. Run `supabase/schema.sql`.
4. Copy `.env.example` to `.env`.
5. Add:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Never put a Supabase service-role key in this frontend.

## Database setup

The complete schema, indexes, RLS policies, Storage policies and Realtime setup are in:

- `supabase/schema.sql`
- `supabase/README.md`

## Build

```bash
npm run build
npm run preview
npm run lint
```

## Deploy to Vercel

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Set the two `VITE_SUPABASE_*` environment variables.
4. Deploy.

The included `vercel.json` rewrites browser routes to `index.html`.
