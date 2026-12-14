-- P4-006: Image constraints — single primary + max 10 images
-- Spec: §5.6.1 R7 (max 10 images, even under concurrency — DB trigger)
-- Spec: §5.6.1 R8 (single primary — DB constraint)
-- Fix: F4.5, F4.6

-- Single primary image per listing (exclusive constraint)
create unique index if not exists listing_image_single_primary
  on listing_image(listing_id) where is_primary = true;

-- Max 10 images per listing (trigger)
create or replace function enforce_max_ten_images()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from listing_image where listing_id = new.listing_id) >= 10 then
    raise exception 'Maximum 10 images per listing'
      using errcode = 'P0003';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_max_ten_images on listing_image;
create trigger trg_enforce_max_ten_images
  before insert on listing_image
  for each row execute function enforce_max_ten_images();