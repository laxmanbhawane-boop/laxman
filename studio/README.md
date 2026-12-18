# Vastu plan studio (Phase 0)

The web app that grows out of the browser prototype in [`../vastu`](../vastu). Phase 0 is
the foundation: sign-in, roles, plans saved in the cloud, and the drawing maths moved into a
tested TypeScript library. See the PRD for the full plan.

## Run it

```bash
cd studio
npm install
npm run dev
```

Without Supabase keys the app runs in **local mode**: no sign-in, and plans are kept in
this browser only. That is enough to try the editor.

## Checks

| Command | What it checks |
| --- | --- |
| `npm test` | Geometry (lengths, typed points, walls from inside sizes, trim, extend, Vastu zones), plan files, prototype import, local saving, sign-in input |
| `npm run typecheck` | TypeScript, strict |
| `npm run build` | Production build into `dist/` |
| `./scripts/test-db.sh` | Runs the migration on a throwaway local Postgres and checks every security rule (needs Postgres 16+ installed) |

GitHub Actions runs all four on every push that touches `studio/`.

## Connect Supabase (cloud saving and sign-in)

1. Create a project at supabase.com. Choose the **Mumbai (ap-south-1)** region, so
   Indian users' data stays in India.
2. In the SQL editor, run `supabase/migrations/0001_foundation.sql`.
3. **Sign-in by phone:** Authentication > Providers > Phone. Turn it on and connect an
   SMS provider (Twilio, MessageBird, Vonage or Textlocal). For Indian numbers the sender
   must be registered on DLT (TRAI rules) before SMS codes are delivered. Until then, use
   email codes: Authentication > Providers > Email, and set the email template to send
   `{{ .Token }}` (a 6-digit code) rather than a magic link.
4. Copy `.env.example` to `.env.local` and fill in the project URL and the anon key from
   Project settings > API. The anon key is meant to be public; row-level security
   protects the data. Never put the `service_role` key in the app.
5. `npm run dev`, sign in once with your own number, then make yourself super admin in
   the SQL editor:

   ```sql
   update public.profiles set role = 'super_admin'
   where id = (select id from auth.users where phone = '91XXXXXXXXXX');
   ```

   After that, give other people roles from the **People** page in the app.

## Roles

| Role | Can |
| --- | --- |
| Home owner / buyer (`member`) | Make and save their own plans |
| Architect / designer (`professional`) | Same as members for now; client sharing comes in Phase 2 |
| Structural engineer (`engineer`) | Same as members for now; reviewing structure comes in Phase 3 |
| Admin (`admin`) | Read all plans and people, for support. Cannot change plans or roles |
| Super admin (`super_admin`) | Everything an admin can, and change roles. Every change is logged |

No one, the super admin included, can save over another person's plan.

## How saving works

- Every save is a new **revision**; all revisions are kept in `project_revisions`.
- A save names the revision it started from. If the plan was saved on another device or
  tab since then, the save is refused and the app offers **Load the latest** or **Keep
  mine as a copy**. Nothing is overwritten silently.
- The editor saves about a second after the last change, and warns before closing the tab
  with unsaved changes.
- Delete is a soft delete (`deleted_at`), so support can restore a plan.

## Layout

```
src/geometry/   the drawing maths, no UI: units, points, walls, trim/extend, Vastu, plan files
src/data/       ProjectStore: CloudStore (Supabase) and LocalStore (browser), same rules
src/auth/       phone / email code sign-in, roles
src/ui/         React screens: sign-in, plans, editor, people
supabase/       migration, and the local test harness for it
```

## The geometry model

- A room is stored by its **clear inside size**. Walls are built outside it, so changing a
  wall's thickness never changes a room's inside size.
- Two rooms up to 1 ft apart get **one partition exactly as thick as the gap**. Rooms that
  touch are open to each other.
- North and south walls run over the corners; east and west walls stop at the room edge, so
  every outside corner is filled once and the outside size is exact.
- All values are in feet, rounded to a millionth of a foot (0.0003 mm) to remove
  floating-point noise. Lengths are shown to the nearest 1/8 inch or 1 mm.

## What Phase 0 does not have yet

These are in the prototype and move across in Phase 1: hand-drawn and curved walls, doors and
windows cut into walls, furniture and markers, the command line, snapping, multiple floors,
3D, the BOQ, and DXF, PDF and GLB export. The prototype importer brings rectangular rooms
across and lists everything it leaves out.
