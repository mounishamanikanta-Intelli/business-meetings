-- Visitor tracking schema — PostgreSQL
-- Run once against the database pointed to by VISITOR_DATABASE_URL
-- Example: psql "$VISITOR_DATABASE_URL" -f tracker/schema.sql

CREATE TABLE IF NOT EXISTS visitor_logs (
    id           BIGSERIAL PRIMARY KEY,
    ip_address   VARCHAR(45)  NOT NULL,
    user_agent   VARCHAR(500),
    referrer     VARCHAR(500),
    landing_page VARCHAR(500),
    visit_date   TIMESTAMP    NOT NULL,
    is_organic   SMALLINT     DEFAULT 0,
    search_engine VARCHAR(50) DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_vl_visit_date    ON visitor_logs (visit_date);
CREATE INDEX IF NOT EXISTS idx_vl_organic       ON visitor_logs (is_organic, visit_date);
CREATE INDEX IF NOT EXISTS idx_vl_search_engine ON visitor_logs (search_engine);

-- Pre-aggregated daily counts for fast dashboard queries
CREATE TABLE IF NOT EXISTS visitor_daily_counts (
    visit_date     DATE        NOT NULL,
    traffic_source VARCHAR(50) NOT NULL,
    visit_count    INTEGER     NOT NULL DEFAULT 0,
    PRIMARY KEY (visit_date, traffic_source)
);
