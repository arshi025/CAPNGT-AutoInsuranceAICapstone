package com.example.javabackend.support;

import org.junit.jupiter.api.extension.ExtendWith;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Runs the annotated test class only when the PostgreSQL database configured through
 * DB_URL / DB_USERNAME / DB_PASSWORD (environment or .env) accepts a connection.
 * Otherwise the tests are reported as skipped instead of failing the build.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@ExtendWith(DatabaseAvailableCondition.class)
public @interface EnabledIfDatabaseAvailable {
}
