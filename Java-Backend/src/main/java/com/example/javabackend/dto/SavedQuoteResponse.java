package com.example.javabackend.dto;

import com.example.javabackend.enums.PackageType;
import com.fasterxml.jackson.annotation.JsonAlias;

import java.math.BigDecimal;
import java.time.Instant;

public record SavedQuoteResponse(
        long id,
        String quoteReference,
        String quoteName,
        PackageType selectedPackage,
        Instant createdAt,
        Snapshot snapshot) {

    public record Snapshot(
            @JsonAlias("schema_version") Integer schemaVersion,
            PricingRequest inputs,
            @JsonAlias("selected_package") PackageType selectedPackage,
            PricingResponse comparison,
            StoredTotals storedTotals,
            String warning) {

        public Snapshot(Integer schemaVersion, PricingRequest inputs, PackageType selectedPackage,
                        PricingResponse comparison) {
            this(schemaVersion, inputs, selectedPackage, comparison, null, null);
        }
    }

    public record StoredTotals(
            String rateVersion,
            BigDecimal basicTotal,
            BigDecimal standardTotal,
            BigDecimal enhancedTotal) {
    }
}
