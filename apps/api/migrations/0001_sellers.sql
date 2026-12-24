CREATE TABLE sellers (
  id uuid PRIMARY KEY,
  region text NOT NULL,
  business_name text NOT NULL,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text NOT NULL,
  address text NOT NULL,
  tax_id text,
  bank_account_last4 text NOT NULL,
  status text NOT NULL CHECK (status IN ('not_submitted', 'checking', 'verified', 'pending_staff_review', 'rejected', 'action_needed')),
  status_reason text,
  reupload_kind text,
  verification_method text CHECK (verification_method IN ('automatic', 'staff')),
  submitted_at timestamptz,
  decided_at timestamptz
);

CREATE INDEX sellers_status_idx ON sellers (status);

CREATE TABLE seller_staff (
  seller_id uuid NOT NULL REFERENCES sellers (id),
  name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'manager', 'staff')),
  added_at timestamptz NOT NULL,
  UNIQUE (seller_id, email)
);

CREATE INDEX seller_staff_email_idx ON seller_staff (email);

CREATE TABLE seller_documents (
  id uuid PRIMARY KEY,
  seller_id uuid NOT NULL REFERENCES sellers (id),
  kind text NOT NULL CHECK (kind IN ('government_id', 'bank_statement', 'bank_account')),
  storage_key text NOT NULL,
  stored_at timestamptz NOT NULL,
  content_type text NOT NULL
);

CREATE INDEX seller_documents_seller_idx ON seller_documents (seller_id);
