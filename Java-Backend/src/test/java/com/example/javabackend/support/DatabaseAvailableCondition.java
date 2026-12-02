package com.example.javabackend.support;

import org.junit.jupiter.api.extension.ConditionEvaluationResult;
import org.junit.jupiter.api.extension.ExecutionCondition;
import org.junit.jupiter.api.extension.ExtensionContext;

import java.io.IOException;
import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/** Checks that the configured PostgreSQL database is reachable before Spring tries to start. */
public class DatabaseAvailableCondition implements ExecutionCondition {

    private static volatile ConditionEvaluationResult cached;

    @Override
    public ConditionEvaluationResult evaluateExecutionCondition(ExtensionContext context) {
        ConditionEvaluationResult result = cached;
        if (result == null) {
            result = probe();
            cached = result;
        }
        return result;
    }

    private static ConditionEvaluationResult probe() {
        Properties dotEnv = loadDotEnv();
        String url = setting("DB_URL", dotEnv, "jdbc:postgresql://localhost:5432/quotes");
        String username = setting("DB_USERNAME", dotEnv, "quotes");
        String password = setting("DB_PASSWORD", dotEnv, "quotes");
        DriverManager.setLoginTimeout(5);
        try (Connection ignored = DriverManager.getConnection(url, username, password)) {
            return ConditionEvaluationResult.enabled("PostgreSQL is reachable");
        } catch (SQLException ex) {
            return ConditionEvaluationResult.disabled(
                    "PostgreSQL is not reachable (set DB_URL, DB_USERNAME, DB_PASSWORD): " + ex.getMessage());
        }
    }

    private static String setting(String key, Properties dotEnv, String fallback) {
        String value = System.getenv(key);
        if (value == null || value.isBlank()) {
            value = System.getProperty(key);
        }
        if (value == null || value.isBlank()) {
            value = dotEnv.getProperty(key);
        }
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static Properties loadDotEnv() {
        Properties properties = new Properties();
        for (Path candidate : new Path[] {Path.of(".env"), Path.of("Java-Backend", ".env")}) {
            if (Files.isRegularFile(candidate)) {
                try (Reader reader = Files.newBufferedReader(candidate)) {
                    properties.load(reader);
                    return properties;
                } catch (IOException ignored) {
                    // fall through to defaults
                }
            }
        }
        return properties;
    }
}
