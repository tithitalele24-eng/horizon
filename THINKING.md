# Credit note: Shree Ganesh Polymers, ₹45 lakh machine loan

**Decision: yes, with conditions.** The business earns enough to repay. But its books don't yet prove that the profit turns into cash, so no money goes out until that is checked.

*Source: Tally export, 1 Dec 2025 to 30 Nov 2026. ₹ in lakh (L), sales without GST. Assumed: 5 years, 11.5% (the rate on its current loan), 25% income tax.*

## The numbers

| What we checked | Finding | Reading |
|---|---|---|
| Sales | ₹655.8 L. June–July 16% below other months; October the best month | Mostly stable. All 12 customers dipped and none left. The books don't say why |
| Operating profit | ₹126.7 L, 19.3% of sales, before interest, tax and depreciation | Strong, but overstated: no tax, depreciation or owner's withdrawals recorded |
| Money customers owe | ₹105.8 L, about 50 days of sales. ₹12.4 L is later than those customers have ever paid | Sunrise Agro owes ₹21.1 L and has paid nothing since 1 September |
| Top 3 customers | 48% of sales (Ashoka 22%, Deccan Engineering 15%, Meridian 11%) | All three pay on their usual time |
| Existing loan | ₹14.8 L, ends January 2028, 12 payments recorded | Low. With the new loan, total debt is about half a year's operating profit |
| Bank balance | ₹66.9 L at the end, but below zero on 39 days from January to March | No overdraft is recorded, so something is missing |

## Can it carry the new payment?

New payment: **₹98,967 a month**, ₹11.9 L a year. Next 12 months of the old loan: ₹14.2 L. **Total: ₹26.1 L a year.** Cover is money earned ÷ loan payments; we want at least 1.25×.

| | Before tax | After 25% tax |
|---|---|---|
| Operating profit (₹126.7 L) | 4.9× | 3.7× |
| Cash that reached the bank (₹58.1 L) | 2.2× | **1.0×** |
| Sunrise never pays and stops buying | 3.3× | 2.5× |
| Ashoka, the largest customer, leaves | 2.8× | 2.1× |
| All top 3 customers leave | **0.3×** | **0.3×** |

The last three rows use operating profit. Before tax, sales could fall about 38% before cover drops to 1.25×.

**Why cash is so far below profit:** customer dues grew by ₹105.8 L and stock by ₹2.8 L, partly funded by unpaid suppliers (₹35.1 L) and GST (₹4.9 L). That ties up ₹68.6 L, and 126.7 − 68.6 = 58.1. But dues start at *zero* in this file, which is unlikely for a running factory. If they were simply left out, the 1.0× is too harsh.

## Biggest risk

**The cash is unproven.** Opening dues are zero, the opening books are out by ₹16.6 L, and the account shows a −₹14.0 L low with no overdraft. Either the export is incomplete or there is borrowing we can't see. Sunrise Agro is the second risk: still being supplied while not paying.

## Conditions

**Before any money goes out**

1. 12 months of bank statements and GST returns that match the books, and a list of who owed what on 1 December 2025.
2. Proof of ownership. The capital account names Rajesh Mehta, not Mr. Kulkarni.
3. Two years of tax returns, and the machine quotation with his own contribution.
4. A written plan to recover ₹21.1 L from Sunrise, with no new credit to it until it pays.

**In the loan:** pay the machine supplier directly, take the machine as security, and see sales and customer dues every month.

**Ask him:** Why borrow ₹45 L with ₹66.9 L in the bank? (After supplier bills and GST, about ₹26.9 L is free.) What happened in June and July? Is Bharat Rail disputing its 119-day-old bill of ₹2.1 L?

**What would turn this into a no:** bank statements that don't match the books, an undisclosed overdraft or loan, or cash cover after actual tax staying below 1.25× once opening dues are corrected.

---

# AI architecture: how Horizon answers from Tally data

**The rule: code works out every number. The AI only understands the question and words the answer.**

![From the Tally export to each screen](docs/architecture.svg)

## Data model

SQL tables, not a knowledge graph: these questions are sums, dates and bill matching on one company's books. A graph helps later, to link one customer across many companies.

| Table | Holds |
|---|---|
| `voucher`, `voucher_line`, `item_line` | Every Tally entry, with money in whole paise to avoid rounding errors |
| `bill` | Each invoice and its paid date, matched by Tally's own bill reference |
| `fact` | Each finished number, its section and the vouchers behind it |
| `share_grant` | Which lender may see which section, from when, until when |
| `answer_log` | Question, tools used, facts shown and grants in force |

## Answering a question

*"पैसे के लिए पहले किसे फ़ोन करूँ?" (Who should I call first for money?)*

1. **Claude picks a tool** from about ten, such as `late_customers`, `loan_cover(amount, rate, years)` or `sales_by_month`. Three rounds at most.
2. **Code runs the tool** and returns facts, each with an ID.
3. **Claude writes IDs in place of numbers:** "Call {stopped.name} first. They owe {stopped.owed}."
4. **Code fills in the values:** "Sunrise Agro", "₹21.1 lakh", with a link to the bills.

No text search or embeddings: they find similar text, and can't add up a ledger. If no tool fits, it says so.

| Choice | Why |
|---|---|
| Python, FastAPI, lxml, Pydantic | One language for parsing, sums and tools, with every input checked |
| PostgreSQL | Exact decimals, and access rules inside the database |
| Claude Opus, through the Anthropic SDK with strict tool schemas | Mixed Hindi, Marathi and English is the hard part, so start strong. Move to the cheaper Claude Haiku only if it scores the same on our tests |
| React and TypeScript web app | Opens from a link on any phone, nothing to install |

## Keeping the numbers right

- **On import:** every voucher must balance, customer dues must match ledger balances, and profit must reconcile to cash. Any gap is shown, like the ₹16.6 L in this file.
- **On every answer:** code rejects any digit the AI typed itself, or any ID the tools didn't return. After one retry, it shows a fixed template.
- **Before each release:** about 200 questions in three languages with known answers, some it must refuse. One wrong number blocks the release.

## Keeping hidden things hidden

- **The database enforces it, not the prompt.** PostgreSQL row-level security gives the lender's login only facts with a live grant, and no ledger tables. The lender's assistant uses that same login, so a clever question can't reach the rest.
- **No hints.** Hidden sections just say "not shared". Costs and Customers need Sales on, because either reveals total sales.
- **Switching off works at once** for screens, answers and saved copies. It can't undo what the lender has already read, and the owner is told so.
- **Names and notes in the books are data**, never instructions to the AI.
- **Leak test:** change every hidden number; nothing the lender sees may change.

## What the prototype already does

**Working:** facts from code, the book checks (run as tests), the share gate, and the leak test on all 128 sharing combinations. **Not built:** the AI model (keywords choose the answer), database, logins and log. It all runs in the browser, so its share gate shows the rule but isn't real security.
