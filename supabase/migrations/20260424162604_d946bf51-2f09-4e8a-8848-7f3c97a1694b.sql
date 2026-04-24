CREATE POLICY "Anyone can delete own farming deposits"
ON public.farming_deposits
FOR DELETE
USING ((wallet_address IS NOT NULL) AND (length(wallet_address) > 30));