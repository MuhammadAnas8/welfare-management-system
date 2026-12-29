-- BHD, KWD, OMR and QAR are accepted currencies but had no rate, so
-- calculate_pkr counted them 1:1 as PKR. The new rates are approximations
-- derived from the existing USD rate (280); adjust them here if needed.
--
-- A currency without a rate now raises an error instead of silently counting
-- as PKR.
CREATE OR REPLACE FUNCTION public.calculate_pkr(
  p_amount numeric,
  p_currency text
)
RETURNS numeric AS $$
DECLARE
  v_rate numeric;
BEGIN
  v_rate := CASE UPPER(p_currency)
    WHEN 'PKR' THEN 1
    WHEN 'USD' THEN 280
    WHEN 'GBP' THEN 350
    WHEN 'EUR' THEN 300
    WHEN 'SAR' THEN 75
    WHEN 'AED' THEN 76
    WHEN 'QAR' THEN 77
    WHEN 'OMR' THEN 728
    WHEN 'BHD' THEN 745
    WHEN 'KWD' THEN 910
  END;

  IF v_rate IS NULL THEN
    RAISE EXCEPTION 'No PKR exchange rate for currency: %', p_currency;
  END IF;

  RETURN p_amount * v_rate;
END;
$$ LANGUAGE plpgsql STABLE;
