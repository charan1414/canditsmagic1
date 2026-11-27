"""Run with python3 tests/order_insert_security.py after lovable auth-session.

Rejected probes leave no rows. The requester must explicitly authorize any
successful checkout-order test, which is performed separately through the UI.
"""
import unittest
from playwright.sync_api import sync_playwright
from lovable_playwright_defaults import signed_in_context


class OrderInsertSecurity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)
        cls.context = signed_in_context(cls.browser)
        cls.page = cls.context.new_page()
        cls.page.goto("http://localhost:8080/account", wait_until="networkidle")
        cls.page.get_by_role("button", name="Sign out", exact=True).wait_for()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def probe(self, overrides):
        result = self.page.evaluate("""async (overrides) => {
            const { supabase } = await import('/src/integrations/supabase/client.ts');
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Signed-in session required');
            const { error } = await supabase.from('orders').insert({
                user_id: user.id, status: 'placed', payment_status: 'pending',
                subtotal: 379, delivery_fee: 0, tax: 19, total: 398,
                payment_method: 'cod', notes: 'Rejected security probe',
                ...overrides,
            });
            return { code: error?.code ?? null, message: error?.message ?? null };
        }""", overrides)
        self.assertEqual(result["code"], "42501", result)
        self.assertIn("row-level security", result["message"] or "")

    def test_customer_cannot_create_paid_order(self):
        self.probe({"payment_status": "paid"})

    def test_customer_cannot_create_order_past_placed(self):
        self.probe({"status": "confirmed"})

    def test_customer_cannot_create_another_users_order(self):
        self.probe({"user_id": "00000000-0000-0000-0000-000000000001"})


if __name__ == "__main__":
    unittest.main()