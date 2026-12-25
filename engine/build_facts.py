"""Turn the Tally export into one file of facts that both sides of the prototype read.

    python3 engine/build_facts.py      # writes web/facts.js

Standard library only. Every number on either screen comes from here, or is
calculated from these numbers in web/core.js. No AI model does any arithmetic.

Tally sign rule: negative = debit, positive = credit. So a bank balance of
-24,50,000 is money IN the bank, not an overdraft.
"""
import json
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
XML = ROOT / "data" / "shree_ganesh_polymers_tally.xml"
OUT = ROOT / "web" / "facts.js"
AS_OF = date(2026, 11, 30)
START = date(2025, 12, 1)
BANK = "Union Commerce Bank - CA 4417"
LOAN = "Term Loan - Sahyadri Co-op Bank"
INTEREST = "Interest on Term Loan"
SALES = "Sales - Moulded Parts"
PURCHASE = "Purchase - Raw Material"


def num(text):
    return float(text.split()[0].split("/")[0])


def read(path=XML):
    root = ET.parse(path).getroot()
    ledgers = {e.get("NAME"): (e.findtext("PARENT"), float(e.findtext("OPENINGBALANCE"))) for e in root.iter("LEDGER")}
    stock = [(e.get("NAME"), num(e.findtext("OPENINGVALUE")), num(e.findtext("CLOSINGVALUE"))) for e in root.iter("STOCKITEM")]
    vouchers = []
    for e in root.iter("VOUCHER"):
        v = {"type": e.findtext("VOUCHERTYPENAME"), "no": e.findtext("VOUCHERNUMBER"), "party": e.findtext("PARTYLEDGERNAME"),
             "date": datetime.strptime(e.findtext("DATE"), "%Y%m%d").date(), "lines": [], "bills": [], "items": []}
        for c in e:
            if c.tag in ("LEDGERENTRIES.LIST", "ALLLEDGERENTRIES.LIST"):
                v["lines"].append((c.findtext("LEDGERNAME"), float(c.findtext("AMOUNT"))))
                v["bills"] += [(b.findtext("NAME"), b.findtext("BILLTYPE"), abs(float(b.findtext("AMOUNT")))) for b in c.findall("BILLALLOCATIONS.LIST")]
            elif c.tag == "ALLINVENTORYENTRIES.LIST":
                v["items"].append((c.findtext("STOCKITEMNAME"), num(c.findtext("RATE")), num(c.findtext("ACTUALQTY")), abs(float(c.findtext("AMOUNT")))))
                # Sales invoices keep their sales-ledger line inside the item; purchases don't.
                v["lines"] += [(a.findtext("LEDGERNAME"), float(a.findtext("AMOUNT"))) for a in c.findall("ACCOUNTINGALLOCATIONS.LIST")]
        vouchers.append(v)
    return ledgers, stock, vouchers


def ym(d):
    return d.strftime("%Y-%m")


def bills(vouchers, kind):
    """Bill number -> bill, with the date it was paid (every bill here is paid in full or not at all)."""
    out = {}
    for v in vouchers:
        if v["type"] == kind:
            no, _, amt = v["bills"][0]
            out[no] = {"no": no, "party": v["party"], "date": v["date"], "amt": amt, "paid": None}
    for v in vouchers:
        for no, kind_, _ in v["bills"]:
            if kind_ == "Agst Ref" and no in out:
                out[no]["paid"] = v["date"]
    return list(out.values())


def dues(sales_bills):
    """'Late' = unpaid for longer than this customer has ever taken. The file has no payment terms."""
    rows = []
    for name in sorted({b["party"] for b in sales_bills}):
        mine = [b for b in sales_bills if b["party"] == name]
        took = [(b["paid"] - b["date"]).days for b in mine if b["paid"]]
        paid = [b for b in mine if b["paid"]]
        opened = sorted((b for b in mine if not b["paid"]), key=lambda b: b["date"])
        rows_open = [{"no": b["no"], "date": b["date"].isoformat(), "amt": b["amt"], "age": (AS_OF - b["date"]).days,
                      "late": (AS_OF - b["date"]).days > max(took)} for b in opened]
        late = [b for b in rows_open if b["late"]]
        later_paid = sum(1 for b in paid if late and b["date"].isoformat() > late[0]["date"])
        status = "ok" if not late else ("skipped" if later_paid else "stopped")
        last = max(paid, key=lambda b: b["paid"])
        rows.append({"name": name, "owed": round(sum(b["amt"] for b in opened), 2), "late": round(sum(b["amt"] for b in late), 2),
                     "lateBills": len(late), "status": status, "usualDays": round(sum(took) / len(took)), "maxDays": max(took),
                     "lastPaid": last["paid"].isoformat(), "laterPaid": later_paid, "open": rows_open})
    rows.sort(key=lambda r: (-r["late"], -r["owed"]))
    ages = [(b["age"], b["amt"]) for r in rows for b in r["open"]]
    band = lambda lo, hi: round(sum(a for g, a in ages if lo <= g <= hi), 2)
    return {"total": round(sum(r["owed"] for r in rows), 2), "late": round(sum(r["late"] for r in rows), 2), "customers": rows,
            "ageing": [["0–30", band(0, 30)], ["31–60", band(31, 60)], ["61–90", band(61, 90)], ["Over 90", band(91, 9999)]],
            "openBills": len(ages)}


def build(path=XML):
    ledgers, stock, vouchers = read(path)
    bal = {k: o for k, (_, o) in ledgers.items()}
    for v in vouchers:
        for name, amt in v["lines"]:
            bal[name] += amt
    months = sorted({ym(v["date"]) for v in vouchers})
    sales_v = [v for v in vouchers if v["type"] == "Sales"]
    net = lambda v: sum(i[3] for i in v["items"])

    by_month = {m: {"m": m, "sales": 0.0, "bills": 0} for m in months}
    by_cust, cust_dip, prices = Counter(), defaultdict(lambda: [0.0, 0.0]), defaultdict(set)
    for v in sales_v:
        m = ym(v["date"])
        by_month[m]["sales"] += net(v)
        by_month[m]["bills"] += 1
        by_cust[v["party"]] += net(v)
        cust_dip[v["party"]][m in ("2026-06", "2026-07")] += net(v)
        for item, rate, _, _ in v["items"]:
            prices[item].add(rate)
    total = sum(by_cust.values())
    s = [by_month[m]["sales"] for m in months]
    dip = s[6] + s[7]
    sales = {"months": list(by_month.values()), "total": total, "bills": len(sales_v),
             "withGst": round(sum(v["bills"][0][2] for v in sales_v), 2),
             "dipAvg": dip / 2, "otherAvg": (total - dip) / 10, "dipPct": 1 - (dip / 2) / ((total - dip) / 10),
             "first3": sum(s[:3]), "last3": sum(s[-3:]), "customerCount": len(by_cust),
             "customersDown": sum(1 for a, b in cust_dip.values() if b / 2 < a / 10),
             "pricesChanged": any(len(p) > 1 for p in prices.values())}

    stock_change = -sum(c - o for _, o, c in stock)
    costs = {k: -bal[k] for k, (g, _) in ledgers.items() if "Expenses" in g and k != INTEREST}
    material = -bal[PURCHASE] - stock_change
    ebitda = total - material - sum(costs.values())
    profit = {"sales": total, "purchases": -bal[PURCHASE], "stockChange": stock_change, "material": material, "costs": costs,
              "ebitda": ebitda, "margin": ebitda / total,
              # What is left of each extra rupee of sales if material, power and freight move with sales
              # and wages, salaries, rent and repairs do not. Used only for the "what if" cases.
              "contribution": 1 - (material + costs["Power & Fuel"] + costs["Freight Outward"]) / total}

    customers = {"list": [{"name": n, "sales": a, "pct": a / total} for n, a in by_cust.most_common()],
                 "top3": sum(a for _, a in by_cust.most_common(3)) / total}

    moves = defaultdict(float)
    for v in vouchers:
        for name, amt in v["lines"]:
            if name == BANK:
                moves[v["date"]] -= amt
    b, day, below, daily = -ledgers[BANK][1], START, [], []
    bank_months = {m: {"m": m, "low": float("inf")} for m in months}
    while day <= AS_OF:
        b += moves[day]
        bm = bank_months[ym(day)]
        bm["end"], bm["low"] = round(b, 2), round(min(bm["low"], b), 2)
        daily.append((b, day))
        if b < 0:
            below.append(day)
        day += timedelta(1)
    low = min(daily)
    assets = -sum(o for _, o in ledgers.values() if o < 0) - sum(o for _, o, _ in stock)
    funds = sum(o for _, o in ledgers.values() if o > 0)
    bank = {"open": -ledgers[BANK][1], "close": round(b, 2), "months": list(bank_months.values()), "daysBelowZero": len(below),
            "belowFrom": below[0].isoformat(), "belowTo": below[-1].isoformat(), "lowest": round(low[0], 2), "lowestOn": low[1].isoformat(),
            "openingGap": assets - funds}

    owed = bal[LOAN]
    principal = [amt for v in vouchers for name, amt in v["lines"] if name == LOAN]
    monthly = -principal[-1]
    ints = [(v["date"], -amt) for v in vouchers for name, amt in v["lines"] if name == INTEREST]
    ints.sort()
    rate = ints[0][1] / ledgers[LOAN][1] * 12
    left = -(-owed // monthly)
    y, mth = divmod(AS_OF.year * 12 + AS_OF.month - 1 + int(left), 12)
    loan = {"lender": "Sahyadri Co-op Bank", "opening": ledgers[LOAN][1], "owed": owed, "principal": monthly, "rate": round(rate, 4),
            "interestPaid": -bal[INTEREST], "paid12": -sum(principal) - bal[INTEREST], "payments": len(principal),
            "nextPayment": monthly + owed * rate / 12, "paymentsLeft": int(left), "ends": f"{y}-{mth + 1:02d}",
            "next12": sum(monthly + (owed - monthly * k) * rate / 12 for k in range(12)),
            "capitalName": next(k for k, (g, _) in ledgers.items() if g == "Capital Account").replace("Capital - ", "")}

    pb = bills(vouchers, "Purchase")
    sup = Counter()
    for v in vouchers:
        if v["type"] == "Purchase":
            sup[v["party"]] += net(v)
    took = [(x["paid"] - x["date"]).days for x in pb if x["paid"]]
    unpaid = [x for x in pb if not x["paid"]]
    suppliers = {"list": [{"name": n, "pct": a / sum(sup.values())} for n, a in sup.most_common()],
                 "top2": sum(a for _, a in sup.most_common(2)) / sum(sup.values()),
                 "owed": round(sum(x["amt"] for x in unpaid), 2), "usualDays": round(sum(took) / len(took)),
                 "oldestDays": max((AS_OF - x["date"]).days for x in unpaid),
                 "gstDue": round(sum(a for k, a in bal.items() if "GST" in k), 2)}

    return {"meta": {"company": "Shree Ganesh Polymers", "place": "Chakan, Pune", "makes": "plastic parts", "ask": 4500000,
                     "purpose": "a new moulding machine", "from": START.isoformat(), "asOf": AS_OF.isoformat(), "vouchers": len(vouchers)},
            "sections": {"sales": sales, "profit": profit, "customers": customers, "dues": dues(bills(vouchers, "Sales")),
                         "bank": bank, "loan": loan, "suppliers": suppliers}}


if __name__ == "__main__":
    facts = build()
    text = json.dumps(facts, indent=1, ensure_ascii=False)
    OUT.write_text("// Generated by engine/build_facts.py from the Tally export. Do not edit by hand.\n"
                   f"var FACTS = {text};\nif (typeof module !== 'undefined') module.exports = FACTS;\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} from {facts['meta']['vouchers']} vouchers")
