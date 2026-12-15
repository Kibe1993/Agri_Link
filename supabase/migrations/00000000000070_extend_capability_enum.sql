-- Extend capability_enum with three new values for the expanded marketplace.
-- Additive and safe: ALTER TYPE ADD VALUE does not affect existing rows.
-- Rollback: leave values unused (no rows reference them — harmless).

-- supplier: businesses/individuals selling agricultural inputs and equipment
alter type capability_enum add value if not exists 'supplier';

-- institution_representative: users authorised to manage an institution's profile and offerings
alter type capability_enum add value if not exists 'institution_representative';

-- organisation_administrator: users with administrative authority over an organisation
alter type capability_enum add value if not exists 'organisation_administrator';

comment on type capability_enum is 'User capabilities: buyer, individual_seller, business_seller, service_provider (original), supplier, institution_representative, organisation_administrator (expansion Phase 2). A user may hold multiple capabilities simultaneously via the user_capability table.';