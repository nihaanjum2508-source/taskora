# Taskora

Taskora is a responsive project management and team collaboration app created for the InternEzy Week 9 full-stack project. It helps teams organize projects, assign work, follow progress, and keep project communication and files together.

Project members can manage tasks on a Kanban board, discuss work in realtime project chat, and review activity through notifications and analytics. Supabase provides authentication, PostgreSQL data, realtime updates, and private file storage.

- **Live site:** [https://taskora-roan-eight.vercel.app/](https://taskora-roan-eight.vercel.app/)
- **GitHub:** [https://github.com/nihaanjum2508-source/taskora](https://github.com/nihaanjum2508-source/taskora)

## Features

### Projects and tasks

- Create, edit, view, and delete projects.
- Invite project members and manage their roles.
- Create, assign, and update tasks with priorities and due dates.
- Track task status with a drag-and-drop Kanban board.

### Team collaboration

- Realtime project chat.
- Notifications for project and task activity.
- Private project file uploads and downloads.
- Project, task, and workload analytics.

### Accounts and interface

- Email registration and sign-in, with protected application routes.
- Profile management and application settings.
- Responsive layouts for desktop, tablet, and mobile.

## Technology

- **React 19** for the user interface.
- **Vite** for local development and production builds.
- **React Router** for client-side navigation.
- **Supabase Auth** for account authentication.
- **Supabase PostgreSQL** with row-level security (RLS) for application data.
- **Supabase Realtime** for live collaboration updates.
- **Supabase Storage** for private project files.
- **Lucide React** for icons and **Recharts** for analytics visualizations.
- **Oxlint** for linting.

## Getting started

### Requirements

- Node.js and npm.
- A Supabase project for authentication, database, realtime, and file storage.

### Install and configure

1. Clone the repository and enter the project directory:

   ```sh
   git clone https://github.com/nihaanjum2508-source/taskora.git
   cd taskora
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. In your Supabase project, open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql). This creates the application tables, policies, functions, storage bucket, and realtime configuration.

4. Copy `.env.example` to `.env` and add the project URL and anon/public key from your Supabase project settings:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   These `VITE_` values are included in the browser build. Use only the Supabase anon/public key in the frontend; never put a service-role key or SMTP credential in `.env`.

5. In Supabase **Authentication** settings, enable the Email provider and keep email confirmation enabled. Set the Site URL to `https://taskora-roan-eight.vercel.app` and add these redirect URLs:

   ```text
   http://localhost:5173/**
   https://taskora-roan-eight.vercel.app/**
   ```

   Configure any SMTP credentials in Supabase Auth settings only. Do not commit them to this repository.

6. Start the development server:

   ```sh
   npm run dev
   ```

   Open the local URL printed by Vite (usually `http://localhost:5173`).

## Supabase data model

The primary schema is in [`supabase/schema.sql`](./supabase/schema.sql):

- `profiles` stores account profile information.
- `projects` stores project details and ownership.
- `project_members` links users to projects and their roles.
- `tasks` stores project work, assignments, priorities, and statuses.
- `messages` stores project chat messages.
- `notifications` stores user notifications and read status.
- `attachments` stores project file metadata and storage paths.

The schema configures row-level security policies and the private `project-files` storage bucket. Review the SQL before applying it to a database that already contains data.

## Main routes

| Route | Purpose |
| --- | --- |
| `/login` | Sign in |
| `/register` | Create an account |
| `/` | Dashboard |
| `/projects` | Browse and manage projects |
| `/projects/:projectId` | View project details |
| `/team` | Manage team members |
| `/tasks` | View and manage tasks |
| `/kanban` | Track tasks on the Kanban board |
| `/chat` | Project chat |
| `/notifications` | View notifications |
| `/files` | Manage project files |
| `/analytics` | Review project and workload analytics |
| `/profile` | Manage profile |
| `/settings` | Configure application preferences |

## Project structure

```text
.
├── public/                 # Static assets
├── src/
│   ├── components/         # Shared interface components
│   ├── context/            # Authentication context
│   ├── hooks/              # Shared React hooks
│   ├── layouts/            # Protected application layout
│   ├── lib/                # Supabase client and preferences
│   ├── pages/              # Application pages
│   ├── routes/             # Route paths
│   ├── services/           # Supabase-backed data operations
│   ├── styles/             # Shared styles
│   ├── App.jsx             # Application routes
│   └── main.jsx            # React entry point
├── supabase/
│   ├── functions/           # Supabase Edge Functions
│   └── schema.sql           # Database schema, policies, and setup
├── .env.example             # Required public environment variable names
└── vite.config.js           # Vite configuration
```

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server. |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run Oxlint. |

## Deployment

The project is deployed at [taskora-roan-eight.vercel.app](https://taskora-roan-eight.vercel.app/). To deploy your own copy:

1. Import the GitHub repository into Vercel.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project environment variables.
3. Use `npm run build` as the build command and `dist` as the output directory.
4. Deploy, then add your deployed domain to the Supabase Auth redirect URL allow list.

The included `vercel.json` rewrites browser routes to `index.html`. Never commit `.env` or other secrets; local environment files are ignored by Git.
