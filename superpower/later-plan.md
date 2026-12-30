# Later plan: left out for now

Status: **not started**. These were left out of [core-plan.md](core-plan.md) on purpose.

## Signing in

| # | Problem today | Fix |
|---|---|---|
| 1 | The app never renews the sign-in. When it runs out (1 hour by default in Supabase), the user goes to the login page and loses the form they were filling in. | Renew it quietly in the background |
| 2 | No "Forgot password". Only the Supabase dashboard can help. | Reset by email, or by a Head Office admin | leave this for now
| 3 | The limit is 60 requests a minute per internet address, so people on the same Wi-Fi share it. | Count per signed-in user. Keep a strict limit on login and signup. users are limited add more if not enough but users are not above 150 for now |

Do number 1 first: it will affect every user from the first day. Until then, a longer sign-in time
can be set in Supabase.

## Safety

| # | Problem today | Fix |
|---|---|---|
| 4 | If saving an audit entry fails, the change still goes through and nobody is told. | Save both together or neither | ok do it
| 5 | Only the money rules in the database have tests. | Tests for who may do what | may be later add in new plan

## Useful, when you need it

- Donor list with everything one person has given (this may need separate tables for donors with thier affiliataion with the branch that may change frequently so its complicated i dont think so needed if you think its simple then add this but i think its needed as we need to keep record of everyone)
- Monthly donors and reminders(this need more planning do it if possible)
- Budgets per category or campaign, such as Ramadan (not needed)
- Closing a month so it can't change (no need for now)
- Excel export, Urdu screens, working without internet(good idea)

Most of the time donataion is almost fixed like every one in pakistan give 300 rs per month and they usually pay for the whole year so no need to pay again ang again similarly for ksa its about 20-30 sar in omr its about 5 may be per month no need to store fixed amount but need to record upto how much a donor is done like a donor may be done for the whole 2026 or may be he is giving 6 month slots may be 3 or may be 1 this need to be recorded while entering donation so make a proper plan for this.

for the sign up i dont want to add as users will be limited and admin can add more how can we do this like should we do as admin add the sign up url can be copy that admin will send to someones whatsapp where he can login and set password we will add pwa later how will this work ?

