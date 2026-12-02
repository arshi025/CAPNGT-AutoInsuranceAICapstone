CREATE TABLE customer (
    id            BIGSERIAL PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    display_name  VARCHAR(100) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT customer_username_not_blank CHECK (btrim(username) <> '')
);

CREATE TABLE rate_configuration (
    id           BIGSERIAL PRIMARY KEY,
    version_code VARCHAR(30) NOT NULL UNIQUE,
    description  VARCHAR(255),
    currency     CHAR(3)     NOT NULL DEFAULT 'USD',
    is_active    BOOLEAN     NOT NULL DEFAULT FALSE,
    config       JSONB       NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT rate_config_is_object CHECK (jsonb_typeof(config) = 'object')
);
CREATE UNIQUE INDEX rate_configuration_one_active ON rate_configuration (is_active) WHERE is_active;

CREATE TABLE saved_quote (
    id                    BIGSERIAL PRIMARY KEY,
    quote_reference       VARCHAR(20)    NOT NULL UNIQUE,
    customer_id           BIGINT         NOT NULL REFERENCES customer (id),
    request_key           UUID           NOT NULL,
    quote_name            VARCHAR(100)   NOT NULL,
    rate_configuration_id BIGINT         NOT NULL REFERENCES rate_configuration (id),
    rate_version_code     VARCHAR(30)    NOT NULL,
    driver_age            INTEGER        NOT NULL CHECK (driver_age BETWEEN 18 AND 80),
    vehicle_age           INTEGER        NOT NULL CHECK (vehicle_age BETWEEN 0 AND 20),
    annual_mileage        INTEGER        NOT NULL CHECK (annual_mileage BETWEEN 0 AND 50000),
    prior_claims          INTEGER        NOT NULL CHECK (prior_claims BETWEEN 0 AND 3),
    comparison_deductible INTEGER        NOT NULL CHECK (comparison_deductible IN (500, 1000, 2000)),
    selected_package      VARCHAR(10)    NOT NULL CHECK (selected_package IN ('BASIC','STANDARD','ENHANCED')),
    basic_total           NUMERIC(12, 2) NOT NULL CHECK (basic_total >= 0),
    standard_total        NUMERIC(12, 2) NOT NULL CHECK (standard_total >= 0),
    enhanced_total        NUMERIC(12, 2) NOT NULL CHECK (enhanced_total >= 0),
    snapshot              JSONB          NOT NULL,
    duplicated_from_id    BIGINT REFERENCES saved_quote (id),
    created_at            TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT saved_quote_name_not_blank CHECK (btrim(quote_name) <> ''),
    CONSTRAINT saved_quote_snapshot_is_object CHECK (jsonb_typeof(snapshot) = 'object'),
    CONSTRAINT saved_quote_customer_request_unique UNIQUE (customer_id, request_key)
);
CREATE INDEX saved_quote_customer_created_idx ON saved_quote (customer_id, created_at DESC);

-- Saved quotes are insert-only
CREATE FUNCTION saved_quote_block_changes() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'saved_quote rows are immutable; create a new quote instead'
        USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER saved_quote_immutable BEFORE UPDATE OR DELETE ON saved_quote
    FOR EACH ROW EXECUTE FUNCTION saved_quote_block_changes();
