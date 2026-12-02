package com.example.javabackend.service;

import com.example.javabackend.service.QuoteConfigService.ActiveConfiguration;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Optional;

/** Test helper exposing the TRAINING-1 configuration exactly as seeded by V3__seed_rate_configuration.sql. */
public final class TrainingRateConfig {

    private static final String MIGRATION = "/db/migration/V3__seed_rate_configuration.sql";

    private TrainingRateConfig() {
    }

    public static ActiveConfiguration activeConfiguration() {
        String sql = readMigration();
        int start = sql.indexOf("'{");
        int end = sql.lastIndexOf("}'::jsonb");
        if (start < 0 || end < 0) {
            throw new IllegalStateException("Could not locate TRAINING-1 JSON in " + MIGRATION);
        }
        String json = sql.substring(start + 1, end + 1);
        return new ActiveConfiguration("TRAINING-1", "Fictional pricing rules for training exercise", "USD",
                QuoteConfigService.parseConfig(json));
    }

    /** A QuoteConfigService that serves TRAINING-1 without a database. */
    public static QuoteConfigService stubService() {
        ActiveConfiguration configuration = activeConfiguration();
        return new QuoteConfigService(null) {
            @Override
            public Optional<ActiveConfiguration> findActiveConfiguration() {
                return Optional.of(configuration);
            }
        };
    }

    private static String readMigration() {
        try (InputStream in = TrainingRateConfig.class.getResourceAsStream(MIGRATION)) {
            if (in == null) {
                throw new IllegalStateException(MIGRATION + " not found on classpath");
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
