# RequestHub — Request Management Platform

A full-stack request management application that allows users to create, submit, review, approve, reject, and track requests through a structured workflow.

Built with **Next.js, TypeScript, Better Auth, and Neon PostgreSQL**, RequestHub provides role-based access control, review feedback, request history, notifications, and user management.

## Live Application

**Live Demo:** https://approve-desk-flame.vercel.app/

**GitHub Repository:** https://github.com/Anindya2007/Approve-Desk

**Video Walkthrough:** https://drive.google.com/file/d/1HZ6Sl6JcvZ1i8r9OzUBZ2WVsjj4_Ggxu/view?usp=drive_link

---

## Features

### 1. Role-Based Access Control

RequestHub supports three user roles:

| Role | Permissions |
|---|---|
| ADMIN | Manage users, view all requests, approve/reject requests, and access administrative dashboards. |
| REVIEWER | Review submitted requests, approve or reject them, and provide feedback. |
| CREATOR | Create requests, submit them for review, track their status, and revise rejected requests. |

All permissions are enforced on the server.

### 2. Request Management

Creators can:
- Create requests with a title and description.
- Save requests as drafts.
- Submit requests for review.
- Track request status.
- Cancel requests before approval.
- Revise rejected requests and resubmit them.

### 3. Review and Decision System

Administrators and reviewers can:
- View requests awaiting review.
- Approve or reject submitted requests.
- Provide a mandatory review description with each decision.
- View their previous review activities.

Creators can view the decision, reviewer information, and feedback associated with their requests.

### 4. Request Workflow

The application follows a controlled request lifecycle:

```text
                    ┌──────────────┐
                    │    DRAFT     │
                    └──────┬───────┘
                           │
                       Submit
                           │
                           ▼
                    ┌──────────────┐
                    │  SUBMITTED   │
                    └──────┬───────┘
                           │
                     Review Decision
                           │
                ┌──────────┼──────────┐
                ▼          ▼          ▼
           APPROVED    REJECTED   CANCELLED
                │          │
                │       Revise
                │          │
                │          ▼
                │        DRAFT
                │          │
                │       Resubmit
                │          │
                │          ▼
                │      SUBMITTED
                │
                ▼
             FINAL
```

**Workflow rules:**
- Only the request owner can submit their own draft.
- Only ADMIN and REVIEWER can approve or reject submitted requests.
- Review descriptions are mandatory for approval and rejection.
- Approved requests are final and cannot be revoked.
- Rejected requests can be revised by their original creator.
- Previous review records are preserved.
- Every important status change is recorded in request activity history.

### 5. Role-Specific Dashboards

**Creator Dashboard**
- Total requests.
- Draft, submitted, approved, rejected, and cancelled requests.
- Personal request history.
- Review feedback and notifications.

**Reviewer Dashboard**
- Pending requests.
- Requests approved by the reviewer.
- Requests rejected by the reviewer.
- Personal review history and statistics.

**Admin Dashboard**
- Total registered users.
- Creator and reviewer counts.
- Request statistics by status.
- All requests across creators.
- Administrative activity.

### 6. User Management

Administrators have access to a dedicated User Management page.

Features include:
- View registered users.
- Assign CREATOR and REVIEWER roles.
- Suspend and restore user accounts.
- View account status.
- Track administrative changes.

Public registrations receive the CREATOR role by default.

### 7. Notifications

RequestHub includes persistent in-app notifications.

Users can:
- Receive notifications when requests are approved or rejected.
- View notification details.
- Navigate directly to the relevant request.
- Track unread notifications.
- Mark notifications as read.

### 8. Responsive Interface

- Responsive dashboard layouts.
- Mobile-friendly navigation.
- Responsive request forms and tables.
- Loading and error states.
- Smooth interactions across screen sizes.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack React framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive design |
| Better Auth | Authentication and session management |
| Neon PostgreSQL | Relational database |
| Node.js `pg` | PostgreSQL database connection |
| Zod | Input validation |
| Vercel | Application deployment |

---

## Project Structure

```text
Approve-Desk/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   └── requests/
│   │   │
│   │   ├── admin/
│   │   │   └── users/
│   │   │
│   │   ├── dashboard/
│   │   ├── login/
│   │   ├── signup/
│   │   └── requests/
│   │
│   ├── components/
│   ├── lib/
│   ├── services/
│   └── types/
│
├── supabase/
│   └── migrations/
│
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

*Note: The migration directory name is retained from the project's development history; the deployed application uses Neon PostgreSQL.*

---

## Database Design

RequestHub uses PostgreSQL through Neon.

The main application tables are:

| Table | Purpose |
|---|---|
| `user` | Better Auth authentication users |
| `session` | User sessions |
| `account` | Authentication account information |
| `verification` | Better Auth verification data |
| `users` | Application profiles and roles |
| `requests` | Request information and status |
| `request_activity` | Request workflow and review history |
| `admin_activity` | Administrative actions and audit history |
| `notifications` | Persistent user notifications |

The application profile is linked to the corresponding Better Auth user using the same user ID.

---

## Getting Started

### Prerequisites

Install:

- Node.js (LTS recommended).
- npm.
- A Neon PostgreSQL account.
- A Better Auth secret.

### 1. Clone the repository

```bash
git clone https://github.com/Anindya2007/Approve-Desk.git

cd Approve-Desk
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

```env
DATABASE_URL=your_neon_postgresql_connection_string

BETTER_AUTH_SECRET=your_better_auth_secret

BETTER_AUTH_URL=http://localhost:3000
```

Use your own Neon connection string and a securely generated Better Auth secret.

Never commit `.env.local` to Git.

### 4. Set up the database

Create a Neon PostgreSQL database.

Apply the SQL migration files in their intended order.

The migrations establish the Better Auth tables, application tables, relationships, request workflow, review history, and notification functionality.

Use the existing migration files as the source of truth for the database schema.

### 5. Start the development server

```bash
npm run dev
```

Open:

http://localhost:3000

---

## Authentication and User Roles

New users can register through the signup page.

Every public registration receives the `CREATOR` role automatically.

To establish administrator and reviewer accounts:

1. Register the accounts through the application.
2. Log in using the administrator account.
3. Open the User Management page.
4. Assign the required roles.

Role changes must be performed through authorized administrative functionality.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |

---

## Deployment

The application is deployed using Vercel.

**Production URL:** https://approve-desk-flame.vercel.app/

Required production environment variables:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

Configure these in Vercel Project Settings → Environment Variables.

Set `BETTER_AUTH_URL` to the actual production domain.

---

## Security

RequestHub implements:

- Server-side authentication and authorization.
- Secure HTTP-only session cookies.
- Role-based access control.
- Request ownership validation.
- Zod input validation.
- Parameterized SQL queries.
- Transaction-based workflow updates.
- Protection against unauthorized status transitions.
- Server-only database access.
- Account suspension and session invalidation.

---

## Future Improvements

Potential enhancements include:

- Automated end-to-end testing.
- Pagination for large request and user lists.
- Advanced filtering and search.
- More detailed analytics and reporting.

---

## Author

**Anindya Sarkar**

GitHub: https://github.com/Anindya2007

---

## License

This project was developed as a full-stack engineering assignment. Unless a license is added to this repository, all rights are reserved by the author.
