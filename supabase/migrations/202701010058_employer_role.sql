-- New login role for self-serve employers. Additive: existing roles unchanged.
-- Must be added in its own migration; the value cannot be used until committed.
alter type account_role add value if not exists 'employer';
