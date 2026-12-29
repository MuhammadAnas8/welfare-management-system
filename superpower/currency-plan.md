# Currency plan

Status: **approved and built**.

Decided from your answers:

- Each branch has one currency: UAE, KSA, Kuwait, Oman and Qatar their own, Pakistani branches PKR. More can be added.
- A branch that needs money asks for it. A Head Office admin picks who sends it: another branch or Head Office.
- The receiving branch confirms the amount that arrived, in its own currency.
- Branches send to Head Office themselves. Only Head Office can send money to a branch.
- The Head Office dashboard shows real money and PKR estimates, separately and together.

## The short answer

1. **Each branch works in one currency.** UAE in AED, KSA in SAR, Pakistan in PKR.
2. **Money stays in that currency until it is sent to Head Office.**
3. **It becomes PKR once, when Head Office receives it.** The admin enters the PKR that really arrived. That is the final amount.

You never have to guess or update an exchange rate. The bank or exchange company
sets the real rate, and the system records the result.

## Example

| Step | UAE branch holds | On the way | Head Office holds |
|---|---|---|---|
| Donors give AED 1,500 | AED 1,500 | - | - |
| Branch spends AED 100 | AED 1,400 | - | - |
| Branch sends AED 1,000 | AED 400 | AED 1,000 | - |
| Head Office receives Rs 75,500 | AED 400 | - | **Rs 75,500** |

The system works out that this transfer's real rate was 75.50, including any fees.
It is saved with the transfer and never changes.

## What is wrong today

**1. Branch balances are kept in PKR, using a fixed rate.**
In the example, today's system would do this:

- AED 1,400 x 76 = Rs 106,400
- minus Rs 75,500 received = **Rs 30,900** left in the UAE branch

The branch really has AED 400, which is Rs 30,400 at that same rate. The extra
Rs 500 does not exist. It appears because the real rate was not exactly 76, and
the error grows with every transfer.

**2. Any branch can record any currency.** In the live data:

| Branch | Its currency | Also has |
|---|---|---|
| Lahore | PKR | 6 donations in QAR (30,000) and 4 in AED (400) |
| Islamabad | PKR | 5 donations in QAR (5,240) |

There is no Qatar branch, yet QAR makes up most of the dashboard total.

**3. Transfers have gaps.**

- A branch can send more money than it has.
- Money on the way still counts as the branch's money.
- A transfer that never arrives cannot be rejected, although the database has a status for it.

## The new rules

| Area | Rule |
|---|---|
| Donations | Always in the branch's currency. The form shows it and there is nothing to choose. |
| Branch expenses | Paid from branch money, in the branch's currency. |
| Head Office expenses | Paid from Head Office money, in PKR. |
| Sending money | In the branch's currency, and never more than the branch has. It leaves the branch balance straight away. |
| Receiving money | Head Office enters the PKR that arrived. |
| Rejected transfer | The money goes back to the branch balance. |
| Branch currency | Cannot be changed once the branch has records. |

Pakistani branches follow the same steps. PKR in, PKR out.

**A donor gives foreign cash to a Pakistani branch:** the branch exchanges it and
records the PKR it got.

**A donor in Qatar, where there is no branch:** either open a Qatar branch, or let
them send the money to an existing branch, which records what it received in its
own currency.

## What the dashboard will show

**Head Office admin**

- **Head Office funds: Rs 75,500.** Real money, no estimate.
- **On the way:** AED 1,000
- **Held in branches:** AED 400, SAR 2,000, Rs 36,000. Each currency is listed separately and never added together.
- **Estimated total in PKR:** small, and marked "about". It uses the real rate from that currency's latest received transfer. A currency with no transfer yet is left out, and the screen says so.

**Branch user**

- Only their own branch, all in their own currency. A UAE user never sees PKR estimates.

## What I would build

1. **Clean up the existing records** (see question 1 below).
2. **Database**
   - calculate branch balances in the branch's currency
   - take money out of the balance when it is sent, and return it if it is rejected
   - block records in the wrong currency
   - stop using the fixed rates
3. **Server**
   - check the balance before a transfer
   - add "reject transfer"
   - remove the estimated PKR field, which nobody needs to fill in any more
   - check expenses against the right balance: branch currency or Head Office PKR
4. **App**
   - donation form without the currency choice
   - Transfers page: send, receive, reject
   - new dashboard numbers

I would test it on a throwaway database first, and ask you before changing the
live one.

## What I do not recommend

| Option | Why not |
|---|---|
| Keep fixed rates | Balances drift away from the real money, and changing a rate changes old totals. |
| Save a rate on every donation (my earlier suggestion) | Old totals stop moving, but they are still guesses. Head Office gets whatever the bank gives, not the rate on the donation day. |
| Fetch live rates from the internet | Still not the rate you actually get, and one more thing that can break. |

## Questions for you

Write your answer under each one.

**1. Are the current donations real or test data?**
they are dummy data

> Answer:

**2. Does every branch hold only one currency?**
ok lets make 1 currency for each

> Answer:

**3. Which Gulf branches do you need?**
for now we need uae, ksa, kuwait, oman,qatar but can add more in future and pakistani cities have multiple branches like lhr,isl,krachi etc

> Answer:

**4. Can Gulf branches spend money locally, or do they send everything to Head Office?**
they can spend locally

> Answer:

**5. Does all money pass through Head Office, or can one branch send to another?**
i think some time we can need money from nearest branch like theri is emergency in uae so instead of asking money from head office uae branch can ask from ksa if they have funds or uae just ask and head admin assign from ksa whatever is best do it

> Answer:

**6. Do you want to see the estimated PKR total, or only real numbers?**

> Answer: real and estimate both in total and separate too

