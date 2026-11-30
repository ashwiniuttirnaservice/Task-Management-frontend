# TaskPilot — Frontend

Next.js 14 App Router frontend for the TaskPilot internal team management system.

## Tech Stack

| Layer         | Library                                |
| ------------- | -------------------------------------- |
| Framework     | Next.js 14 (App Router)                |
| Styling       | Tailwind CSS v3 + custom design tokens |
| Icons         | Lucide React                           |
| State / Cache | TanStack Query v5                      |
| HTTP client   | Axios                                  |
| Forms         | React Hook Form + Zod                  |
| Export        | xlsx (Excel export)                    |

## Folder Structure

```
client-nextjs/
├── app/
│   ├── layout.js              # Root layout — wraps AppProvider
│   ├── page.js                # Root redirect → /dashboard
│   ├── login/                 # Public login page
│   └── (dashboard)/           # Route group — all protected pages
│       ├── layout.js          # Wraps ClientShell
│       ├── dashboard/         # Admin: summary stats
│       ├── tasks/             # Admin: full task management
│       ├── members/           # Admin: team member CRUD
│       ├── projects/          # Admin: project management
│       ├── reports/           # Admin: daily/weekly reports
│       ├── my-tasks/          # Employee: own task list
│       └── profile/           # Employee: own profile
├── components/                # UI components (all client unless noted)
├── actions/                   # Server Actions (taskActions, teamActions, projectActions)
├── context/                   # AuthContext, UIContext, AppContext
├── lib/
│   ├── serverApi.js           # Server-side fetch helper (RSC)
│   ├── api.js                 # Axios client (browser)
│   ├── schemas.js             # Zod validation schemas
│   ├── helpers.js             # Date, initials, etc.
│   └── excelExport.js         # xlsx export utility
└── docs/                      # This folder
```

## Running Locally

```bash
npm install
npm run dev        # starts on http://localhost:3000
```

## Environment Variables

| Variable              | Description                 | Default                     |
| --------------------- | --------------------------- | --------------------------- |
| `NEXT_PUBLIC_API_URL` | Base URL of the Express API | `http://localhost:5002/api` |

Create a `.env.local` file at the project root if you need to override the default.

## Design Tokens

Tailwind is extended with the following semantic color tokens (defined in `tailwind.config.js` and mirrored as CSS vars in `globals.css`):

`primary`, `primary-dark`, `primary-light`, `teal`, `teal-light`, `amber`, `amber-light`, `blue`, `blue-light`, `danger`, `danger-light`, `surface`, `bg`, `border`, `text-primary`, `text-secondary`, `text-muted`

Dark mode uses `body.dark-mode` to swap the CSS var values.
