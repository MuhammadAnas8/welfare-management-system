# Core plan: what to fix and what to add

Status: **answered and built** (29 December 2026). Your answers are at the end.

| Built | Notes |
|---|---|
| 1.4 No double saves | Donations, expenses, transfers and requests |
| 1.6 Tests | Money rules only: `pnpm test:db` in `server/` |
| 2.1, 2.2, 2.3 Search, filters, voided records | |
| 2.4 Correct a transfer | Each side corrects its own amount, for 7 days. The receiver can also say it never arrived. |
| 2.5 Dashboard links | Open the records that are waiting |
| 3.1 Opening balances | On the new Balances & Rates page |
| 3.2, 3.4, 3.5 Donation date, payment method, Head Office donations | |
| Your request: only branch admins confirm money | Head Office admins only confirm money sent to Head Office |
| Your request: 7 days to correct expenses and transfers | Counted from the approval, or from when the money was received |
| Your request: reference rates | On the Balances & Rates page |

Not built because you don't need it: 3.3 funds, 4.2 photos of bills, 4.3 people helped.
Everything else moved to [later-plan.md](later-plan.md).

Left out on purpose: the Settings and Profile pages.

## The short answer

Recording, approving, sending and reporting money works, and the database refuses to spend money
that isn't there. What is missing falls in three groups:

1. **Things that will block people in daily use:** being signed out, forgotten passwords, finding a record.
2. **Money the system can't describe yet:** starting balances, donation dates, Zakat, cash or bank.
3. **Proof:** receipts for donors, bills for expenses, who was helped.

## Step 1: Fix first

| # | Problem today | Fix |
|---|---|---|
| 1.1 | The app never renews the sign-in. When it runs out (1 hour by default in Supabase), the user is sent to the login page and loses the form they were filling in. | Renew it quietly in the background |
| 1.2 | No "Forgot password". Someone who forgets it can't get back in without the Supabase dashboard. | Reset by email, or by an admin (question 6) |
| 1.3 | The limit is 60 requests a minute per internet address. People on the same Wi-Fi share it, and behind some hosting everyone would. | Count per signed-in user. Keep a strict limit on login and signup. |
| 1.4 | On a slow connection, sending the same donation twice saves it twice. | Give each form an id, so the server saves it once |
| 1.5 | If saving an audit entry fails, the change still goes through and nobody is told. | Save both together or neither |
| 1.6 | No automated tests. My tests were thrown away after each module. | Keep tests for balances, permissions and approvals in the project |

## Step 2: Find and correct records

| # | Missing today | Add |
|---|---|---|
| 2.1 | Donations can only be filtered by branch. Expenses only by branch and status. | Search by donor, phone, title or expense number, plus dates and category |
| 2.2 | Transfers can't be filtered by status, and rows waiting for you are mixed with old ones. | Status filter |
| 2.3 | Voided donations and expenses disappear. Only the audit log shows them. | "Voided" filter, with the reason and who did it |
| 2.4 | A transfer confirmed with a wrong amount can never be corrected. | Head Office admins can correct it, with a reason. Balances are checked again. |
| 2.5 | The dashboard counts what is waiting, but the links open the full list. Branch admins aren't told about their own drafts. | A "Waiting for you" list that opens the exact records |

## Step 3: Describe the money correctly

| # | Missing today | Add |
|---|---|---|
| 3.1 | A branch that already has money can only enter it as a pretend donation, which makes the reports wrong. | Opening balance per branch and for Head Office |
| 3.2 | A donation always gets today's date. Money collected on Friday and entered on Monday, or old records, land in the wrong month. | Donation date, never in the future |
| 3.3 | All donations are one pot. Zakat can't be kept apart or proven to be spent correctly. | Fund on donations, expenses and transfers: General, Zakat, Sadqah... (question 1) |
| 3.4 | Nothing says if money is cash or in a bank, so the balance can't be compared with the real one. | Payment method (question 2) |
| 3.5 | Head Office can only receive transfers, not donations. | Donations straight to Head Office (question 3) |

**3.3 is the biggest change.** Every balance is then kept per fund, and Zakat can't pay for
something else. It is much easier before there is a lot of real data, so decide it early.

## Step 4: Proof

| # | Missing today | Add |
|---|---|---|
| 4.1 | Donors get nothing. | Receipt with a number and the logo, shared by WhatsApp like the reports |
| 4.2 | Expenses are approved without seeing a bill. | Photo of the bill, taken with the phone. Private storage. |
| 4.3 | Nothing records who was helped. The same family can be helped twice by two branches. | People helped: name, CNIC, phone, and what they received (question 4) |

## Later, only if you need it

- Monthly donors and reminders
- Donor list with everything one person has given
- Budgets per category or campaign, such as Ramadan
- Closing a month so it can't change
- Excel export, Urdu screens, working without internet

## Order I recommend

1. Step 1, because it affects everyone from the first day
2. 3.1 to 3.4, before real data goes in
3. Step 2
4. 4.1 and 4.2, then 4.3

## Questions for you

1. **Zakat:** must it be kept apart from other donations? If yes, which funds do you need?
   My suggestion: Zakat, Sadqah, General.
   Answer: seri welfare is not like ordinary and didnt accept zaqat sadqa etc they received amounts from earners of village and spend on them so no need to differentiate .
2. **Cash and bank:** do you only want to note how a donation was paid, or a separate balance for
   cash and for each bank account? My suggestion: only note it for now.
   Answer: only note
3. **Head Office:** do people donate directly to Head Office, without a branch?
   Answer: yes people can donate directly
4. **People you help:** do you want to record them? If yes, is it a problem to store CNIC numbers?
   My suggestion: yes, visible to admins only.
   Answer: no need to add cnic just in description names etc are enoutg as all are from same village
5. **Bills:** should a photo be required for every expense, only above an amount, or optional?
   My suggestion: optional at first.
   Answer:dont think so we need this for now at least
6. **Forgotten passwords:** by email, or should a Head Office admin set a new one? Email needs an
   email service. My suggestion: the admin, if many users don't use email.
   Answer: leave for now will add later
7. **Approvals:** today a branch admin can record and approve their own expense, of any amount.
   Is that fine, or should a second person approve large ones? From what amount?
   Answer: no group admin can approve from their branch
8. **Existing data:** is the app already used with real money? Do you have old records on paper or
   in Excel to bring in?
   Answer: prevous work is done on paper i dont have rn.

   as superadmin has currently all the access but if there is inter branch transfer i want only branch admin can receive the payment currently super admin is approving and he is also receiving that can cause issues as users are not very techy this can make confusion only branch admin can confirm receiving. do a better solution for this. 2nd thing is can we also add 7 day lock on transfer and expenses as users are not familiar they may make mistakes in start.
also add reference currenct rate for now so we can calculate estimate even if last record for that cur is not available

for now leave sign in related issues you can add those left out issues in separate plan but for now do related to money and other important stuff
