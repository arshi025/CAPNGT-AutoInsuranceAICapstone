package com.example.javabackend.dto;

import com.example.javabackend.enums.PackageType;

import java.util.UUID;

/** Prices are intentionally not accepted from the client; the server recalculates them. */
public record SaveQuoteRequest(
        String quoteName,
        UUID saveRequestKey,
        PackageType selectedPackage,
        PricingRequest pricingInputs) {
}
