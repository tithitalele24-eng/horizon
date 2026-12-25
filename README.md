# Horizon: one loan, two sides

A clickable prototype for the Horizon Product Challenge. A factory owner wants ₹45 lakh for a moulding machine, and a credit officer decides. Both read the same numbers from one Tally export.

![The owner's phone and the lender's screen, side by side](docs/both-sides.png)

**Read next:** [the credit note and the AI architecture](THINKING.md)

## Open it

1. Click the green **Code** button, then **Download ZIP**, and unzip it.
2. Double-click `index.html`.

No installs and no API keys. Use the buttons at the top to switch between **Owner**, **Both** and **Lender**.

To run it from a terminal instead:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Two tabs in the same browser stay in step.

## Check the numbers

Rebuild the numbers from the Tally file (Python 3, standard library only):

```bash
python3 engine/build_facts.py
```

Run the tests (Node 18 or newer for the second):

```bash
python3 -m unittest discover tests
```

```bash
node --test tests/core.test.js
```

## A 2-minute walk through

Click **Reset** at the top right to start from the beginning.

1. **Owner, Home:** who to call today and what to say, then four questions with the answers already showing.
2. **Owner, Loan:** can he afford it, the monthly payment, and what to sort out first. Tap a line for more.
3. **Lender:** 4 of 7 sections are shared at the start (a sample choice). A lock marks the screens with something held back. Click **Ask to see the rest**.
4. **Owner:** the request arrives, with what it will reveal. Tap **Show it**.
5. **Lender:** Sunrise Agro now shows under **Customers** and the January–March bank dip under **Books**. In **Ask and decide**, tick questions, send them, then make an offer.
6. **Owner:** the offer and its conditions arrive in Hindi, Marathi or English.

## How it is built

| File | Job |
|---|---|
| `engine/build_facts.py` | Reads the Tally XML and writes `web/facts.js`. The only place books are read |
| `web/core.js` | Sharing rules, loan maths, answers. Lender functions take a *packet* of shared sections, never the full facts |
| `web/lender.js` | Lender's screen. Never given the full facts |
| `web/owner.js` | Owner's phone screens in three languages |
| `web/app.js` | State and clicks |

## How we know the numbers are right

- Every voucher balances, and customer dues match the ledger balances.
- Operating profit, less money tied up in dues and stock, equals the cash that moved through the bank.
- Sharing is tested by scrambling every section the owner did not share, in all 128 combinations. The lender's screen and answers must not change by one character.

## Assumptions

- Figures are as of 30 November 2026. Sales exclude GST.
- "Late" means later than that customer has ever paid before. The file has no payment terms.
- The interest rate starts at 11.5%, worked out from the existing loan's interest. Term: 5 years.
- Income tax is assumed at 25% of profit where shown. The books record none.
- "What if" cases assume material, power and freight move with sales; other costs don't.

## Limits of this prototype

- **No AI model is called.** Questions are matched by keywords and code fills in the numbers. In a full build a model would choose the question and phrase the answer; code would still supply every number.
- **It runs entirely in the browser**, so someone using developer tools could find the full data. The sharing rule is real in the code, but a full build must apply it on a server.
- Hindi and Marathi text needs checking by a native speaker.
