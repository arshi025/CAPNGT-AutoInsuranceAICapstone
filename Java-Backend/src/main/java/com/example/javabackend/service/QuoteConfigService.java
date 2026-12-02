package com.example.javabackend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Reads the single active rate configuration row. */
@Service
public class QuoteConfigService {

    private static final String ACTIVE_CONFIG_SQL = """
            SELECT version_code, description, currency, config::text AS config_json
            FROM rate_configuration
            WHERE is_active = TRUE
            """;

    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {
    };

    /** Keeps decimals as BigDecimal so 1.30 stays 1.30. */
    private static final ObjectMapper CONFIG_MAPPER = JsonMapper.builder()
            .enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
            .build();

    private final JdbcTemplate jdbcTemplate;

    public QuoteConfigService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<ActiveConfiguration> findActiveConfiguration() {
        List<ActiveConfiguration> rows = jdbcTemplate.query(ACTIVE_CONFIG_SQL, (rs, rowNum) -> new ActiveConfiguration(
                rs.getString("version_code"),
                rs.getString("description"),
                rs.getString("currency"),
                parseConfig(rs.getString("config_json"))));
        return rows.stream().findFirst();
    }

    static Map<String, Object> parseConfig(String json) {
        try {
            Map<String, Object> config = CONFIG_MAPPER.readValue(json, MAP_TYPE);
            if (config == null) {
                throw new IllegalStateException("Active rate configuration contains invalid JSON");
            }
            return config;
        } catch (JacksonException | IllegalArgumentException ex) {
            throw new IllegalStateException("Active rate configuration contains invalid JSON", ex);
        }
    }

    public record ActiveConfiguration(
            String versionCode,
            String description,
            String currency,
            Map<String, Object> config) {
    }
}
