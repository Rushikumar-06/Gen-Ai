# GenAI Club website: Phase 2 plan

Phase 2 turns the club site into a platform for one college with many branches. Students get accounts, and each branch gets its own staff. Reading still needs no account.

## Branches

- `/branches` lists them, and `/branches/[slug]` shows one branch's events, announcements, updates, articles, projects, students, discussions and team.
- Every list can be filtered by branch. A branch filter also keeps content that belongs to the whole club.
- Super Admins add branches, each with a name. The college’s name is set once, in Settings. A branch that still has people or content can't be deleted.

## Accounts

- Students sign up at `/sign-up` with a name, email, password (typed twice, at least 6 characters) and branch. There is no Google sign-in and no email sending.
- Staff and students share one `Person` table and one sign-in page.
- The branch always comes from the account, never from a form, so it can't be faked for one post. Students can change their branch; what they already posted keeps the old one. Only a Super Admin can move staff.
- Changing or resetting a password and suspending an account sign that person out everywhere at once. Each session carries a version number that is checked on every request.
- Event registrations made as a guest are never linked to an account by email, because addresses aren't verified.

## Roles

- Super Admin, Branch President and Content Manager, as described in the README. `lib/access.ts` holds the rules and `lib/access.test.ts` checks them.
- Content outside someone's reach answers "not found", so its existence isn't revealed.
- The last Super Admin is safe: nobody can suspend, move or delete themselves.

## Profiles

- `/students/[handle]` shows projects, skills, achievements, certifications, hackathons, links, published articles, events attended and the branch.
- Profiles are private until the student publishes them.

## Submissions

- Students send articles, projects and opportunities to their own branch's staff, who publish them, ask for changes or decline them. Asking for changes and declining need a note.
- A review applies only to the version the reviewer read. If the student edits it in between, the review is refused.
- Articles and projects can have one uploaded image: JPG, PNG or WebP, up to 2 MB, and 10 uploads a day for each student. Staff see it during review. An image that nothing uses any more is removed when the student replaces it, withdraws the submission or deletes the account.
- Project submissions go to Branch Presidents and Super Admins, who look after projects.
- Submissions stay out of the normal editor until they are published.

## Discussions

- Every discussion is about one published article, event or update, and appears on that page too.
- Posts go live straight away. Students report posts; staff hide, lock or keep them. Hiding settles the open reports.
- Staff of the author's branch and staff of the content's branch can both moderate.

## Known limits

- Email addresses aren't verified, and a forgotten password needs a member of staff to send a link by hand. An email service would solve both.
- A suspended student could sign up again with another address.
- Students can't upload images into the text of an article, only link to them.
