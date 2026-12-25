"""python3 -m unittest discover tests"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "engine"))
import build_facts as bf  # noqa: E402

F = bf.build()["sections"]


class Books(unittest.TestCase):
    def test_every_voucher_balances(self):
        for v in bf.read()[2]:
            self.assertAlmostEqual(sum(a for _, a in v["lines"]), 0, delta=0.05, msg=v["no"])

    def test_profit_reconciles_to_cash(self):
        """Operating profit, less money tied up, must equal the cash the bank account shows."""
        from_profit = (F["profit"]["ebitda"] - F["dues"]["total"] - F["profit"]["stockChange"]
                       + F["suppliers"]["owed"] + F["suppliers"]["gstDue"])
        from_bank = F["bank"]["close"] - F["bank"]["open"] + F["loan"]["paid12"]
        self.assertAlmostEqual(from_profit, from_bank, delta=1)

    def test_headline_numbers(self):
        """Known answers, checked by hand against the file."""
        for got, want in [(F["sales"]["total"], 65578062.50), (F["profit"]["ebitda"], 12672006.50), (F["dues"]["total"], 10577473.39),
                          (F["bank"]["close"], 6690694.35), (F["loan"]["owed"], 1480000), (F["suppliers"]["owed"], 3512029.28)]:
            self.assertAlmostEqual(got, want, delta=1)
        self.assertAlmostEqual(F["customers"]["top3"], 0.4792, places=4)
        self.assertAlmostEqual(F["sales"]["dipPct"], 0.1605, places=4)
        self.assertEqual(F["sales"]["customersDown"], 12)
        self.assertEqual(F["bank"]["daysBelowZero"], 39)
        self.assertAlmostEqual(F["loan"]["rate"], 0.115, places=4)

    def test_dues_agree_with_ledger_balances(self):
        ledgers, _, vouchers = bf.read()
        bal = {k: o for k, (_, o) in ledgers.items()}
        for v in vouchers:
            for n, a in v["lines"]:
                bal[n] += a
        for c in F["dues"]["customers"]:
            self.assertAlmostEqual(c["owed"], -bal[c["name"]], delta=1, msg=c["name"])

    def test_who_to_call(self):
        c = F["dues"]["customers"]
        self.assertEqual([(x["name"], x["status"], x["lateBills"]) for x in c if x["status"] != "ok"],
                         [("Sunrise Agro Equipment", "stopped", 4), ("Bharat Rail Fabrication", "skipped", 1)])


if __name__ == "__main__":
    unittest.main()
