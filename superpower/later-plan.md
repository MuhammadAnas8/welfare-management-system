# Later plan: left out for now

Status: **not started**. These were left out of [core-plan.md](core-plan.md) on purpose.

## Signing in

| # | Problem today | Fix |
|---|---|---|
| 1 | The app never renews the sign-in. When it runs out (1 hour by default in Supabase), the user goes to the login page and loses the form they were filling in. | Renew it quietly in the background |
| 2 | No "Forgot password". Only the Supabase dashboard can help. | Reset by email, or by a Head Office admin |
| 3 | The limit is 60 requests a minute per internet address, so people on the same Wi-Fi share it. | Count per signed-in user. Keep a strict limit on login and signup. |

Do number 1 first: it will affect every user from the first day. Until then, a longer sign-in time
can be set in Supabase.

## Safety

| # | Problem today | Fix |
|---|---|---|
| 4 | If saving an audit entry fails, the change still goes through and nobody is told. | Save both together or neither |
| 5 | Only the money rules in the database have tests. | Tests for who may do what |

## Useful, when you need it

- Receipt for donors with a number and the logo, shared by WhatsApp
- Donor list with everything one person has given
- Monthly donors and reminders
- Budgets per category or campaign, such as Ramadan
- Closing a month so it can't change
- Excel export, Urdu screens, working without internet
