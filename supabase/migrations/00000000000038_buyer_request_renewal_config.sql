-- Seed buyer_request_renewal_fee pricing config (default: free).

insert into pricing_config (key, value, description)
values ('buyer_request_renewal_fee', '0', 'Fee for renewing an expired buyer request. 0 = free.')
on conflict (key) do nothing;