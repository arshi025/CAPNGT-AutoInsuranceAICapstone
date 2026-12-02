package com.example.javabackend.repository;

import com.example.javabackend.dto.PricingRequest;
import com.example.javabackend.dto.PricingResponse;
import com.example.javabackend.dto.SaveQuoteRequest;
import com.example.javabackend.enums.PackageType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Insert-only access to saved_quote. This class never issues UPDATE or DELETE. */
@Repository
public class JdbcSavedQuoteRepository {

    private static final String COLUMNS = """
            id, quote_reference, customer_id, request_key, quote_name, selected_package,
            driver_age, vehicle_age, annual_mileage, prior_claims, comparison_deductible,
            snapshot::text AS snapshot, created_at, rate_version_code,
            basic_total, standard_total, enhanced_total""";

    private static final RowMapper<Row> ROW_MAPPER = JdbcSavedQuoteRepository::mapRow;

    private final JdbcTemplate jdbcTemplate;

    public JdbcSavedQuoteRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<Long> findCustomerIdByUsername(String username) {
        List<Long> ids = jdbcTemplate.queryForList("SELECT id FROM customer WHERE username = ?", Long.class, username);
        return ids.stream().findFirst();
    }

    public Optional<Row> findByCustomerAndKey(long customerId, UUID requestKey) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM saved_quote WHERE customer_id = ? AND request_key = ?",
                ROW_MAPPER, customerId, requestKey).stream().findFirst();
    }

    public Optional<Row> findOwnedById(long customerId, long quoteId) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM saved_quote WHERE customer_id = ? AND id = ?",
                ROW_MAPPER, customerId, quoteId).stream().findFirst();
    }

    public List<Row> findAllOwned(long customerId) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM saved_quote WHERE customer_id = ? ORDER BY created_at DESC, id DESC",
                ROW_MAPPER, customerId);
    }

    public Optional<Long> findRateConfigurationId(String versionCode) {
        List<Long> ids = jdbcTemplate.queryForList(
                "SELECT id FROM rate_configuration WHERE version_code = ?", Long.class, versionCode);
        return ids.stream().findFirst();
    }

    /**
     * Inserts a saved quote. Returns empty when another request with the same (customer, request key)
     * won the race; the caller should re-read by key.
     */
    public Optional<Row> insert(long customerId, SaveQuoteRequest request, long rateConfigurationId,
                                PricingResponse comparison, String snapshotJson) {
        String quoteReference = "Q-" + UUID.randomUUID().toString().replace("-", "").substring(0, 18);
        PricingRequest inputs = request.pricingInputs();
        String sql = """
                INSERT INTO saved_quote (
                    quote_reference, customer_id, request_key, quote_name, rate_configuration_id, rate_version_code,
                    driver_age, vehicle_age, annual_mileage, prior_claims, comparison_deductible, selected_package,
                    basic_total, standard_total, enhanced_total, snapshot)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb)
                ON CONFLICT ON CONSTRAINT saved_quote_customer_request_unique DO NOTHING
                RETURNING\s""" + COLUMNS;
        List<Row> rows = jdbcTemplate.query(sql, ROW_MAPPER,
                quoteReference,
                customerId,
                request.saveRequestKey(),
                request.quoteName(),
                rateConfigurationId,
                comparison.rateVersion(),
                inputs.driverAge(),
                inputs.vehicleAge(),
                inputs.annualMileage(),
                inputs.priorClaims(),
                inputs.comparisonDeductible(),
                request.selectedPackage().name(),
                comparison.basic().annualTotal(),
                comparison.standard().annualTotal(),
                comparison.enhanced().annualTotal(),
                snapshotJson);
        return rows.stream().findFirst();
    }

    private static Row mapRow(ResultSet rs, int rowNum) throws SQLException {
        Timestamp createdAt = rs.getTimestamp("created_at");
        return new Row(
                rs.getLong("id"),
                rs.getString("quote_reference"),
                rs.getLong("customer_id"),
                rs.getObject("request_key", UUID.class),
                rs.getString("quote_name"),
                PackageType.valueOf(rs.getString("selected_package")),
                new PricingRequest(
                        intOrNull(rs, "driver_age"),
                        intOrNull(rs, "vehicle_age"),
                        intOrNull(rs, "annual_mileage"),
                        intOrNull(rs, "prior_claims"),
                        intOrNull(rs, "comparison_deductible")),
                rs.getString("snapshot"),
                createdAt == null ? null : createdAt.toInstant(),
                rs.getString("rate_version_code"),
                rs.getBigDecimal("basic_total"),
                rs.getBigDecimal("standard_total"),
                rs.getBigDecimal("enhanced_total"));
    }

    private static Integer intOrNull(ResultSet rs, String column) throws SQLException {
        int value = rs.getInt(column);
        return rs.wasNull() ? null : value;
    }

    public record Row(
            long id,
            String quoteReference,
            long customerId,
            UUID requestKey,
            String quoteName,
            PackageType selectedPackage,
            PricingRequest pricingInputs,
            String snapshotJson,
            Instant createdAt,
            String rateVersion,
            BigDecimal basicTotal,
            BigDecimal standardTotal,
            BigDecimal enhancedTotal) {
    }
}
