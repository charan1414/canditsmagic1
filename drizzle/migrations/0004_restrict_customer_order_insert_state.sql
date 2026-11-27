DROP POLICY IF EXISTS "Users insert own orders" ON public.orders;

CREATE POLICY "Users insert own orders" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'placed'
    AND payment_status = 'pending'
  );