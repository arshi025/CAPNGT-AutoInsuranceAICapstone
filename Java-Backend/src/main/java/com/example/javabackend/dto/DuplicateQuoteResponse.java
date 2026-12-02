package com.example.javabackend.dto;

import com.example.javabackend.enums.PackageType;

public record DuplicateQuoteResponse(
        String quoteName,
        PackageType selectedPackage,
        PricingRequest pricingInputs,
        PricingResponse comparison) {
}
