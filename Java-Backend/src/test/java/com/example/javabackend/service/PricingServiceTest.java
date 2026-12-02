package com.example.javabackend.service;

import com.example.javabackend.dto.PricingRequest;
import com.example.javabackend.dto.PricingResponse;
import com.example.javabackend.enums.PackageType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PricingServiceTest {

    private final PricingService pricingService = new PricingService(TrainingRateConfig.stubService());

    private static PricingRequest request(int driverAge, int vehicleAge, int mileage, int claims, int deductible) {
        return new PricingRequest(driverAge, vehicleAge, mileage, claims, deductible);
    }

    private static BigDecimal dec(String value) {
        return new BigDecimal(value);
    }

    @Test
    void benchmarkQuoteMatchesExpectedPrices() {
        PricingResponse response = pricingService.compare(request(30, 3, 12000, 0, 1000));

        assertThat(response.rateVersion()).isEqualTo("TRAINING-1");
        assertThat(response.currency()).isEqualTo("USD");
        assertThat(response.period()).isEqualTo("ANNUAL");
        assertThat(response.comparisonDeductible()).isEqualTo(1000);
        assertThat(response.deductibleFactor()).isEqualByComparingTo("0.85");

        assertThat(response.riskFactors().driverFactor()).isEqualByComparingTo("1.00");
        assertThat(response.riskFactors().mileageFactor()).isEqualByComparingTo("1.00");
        assertThat(response.riskFactors().claimsFactor()).isEqualByComparingTo("1.00");
        assertThat(response.riskFactors().vehicleFactor()).isEqualByComparingTo("1.17");

        assertThat(response.basic().packageType()).isEqualTo(PackageType.BASIC);
        assertThat(response.basic().liability()).isEqualTo(dec("702.00"));
        assertThat(response.basic().collision()).isEqualTo(dec("0.00"));
        assertThat(response.basic().comprehensive()).isEqualTo(dec("0.00"));
        assertThat(response.basic().annualTotal()).isEqualTo(dec("702.00"));

        assertThat(response.standard().packageType()).isEqualTo(PackageType.STANDARD);
        assertThat(response.standard().collision()).isEqualTo(dec("204.00"));
        assertThat(response.standard().comprehensive()).isEqualTo(dec("0.00"));
        assertThat(response.standard().annualTotal()).isEqualTo(dec("906.00"));
        assertThat(response.standard().deductible()).isEqualTo(1000);
        assertThat(response.standard().deductibleApplicable()).isTrue();

        assertThat(response.enhanced().packageType()).isEqualTo(PackageType.ENHANCED);
        assertThat(response.enhanced().collision()).isEqualTo(dec("204.00"));
        assertThat(response.enhanced().comprehensive()).isEqualTo(dec("102.00"));
        assertThat(response.enhanced().annualTotal()).isEqualTo(dec("1008.00"));
        assertThat(response.enhanced().deductible()).isEqualTo(1000);
        assertThat(response.enhanced().deductibleApplicable()).isTrue();
    }

    @Test
    void factorsAreNotRounded() {
        PricingResponse response = pricingService.compare(request(30, 3, 12000, 0, 1000));
        assertThat(response.riskFactors().claimsFactor()).isEqualTo(dec("1.00"));
        assertThat(response.riskFactors().vehicleFactor()).isEqualTo(dec("1.17"));
        assertThat(response.riskFactors().driverFactor()).isEqualTo(dec("1.00"));
    }

    @ParameterizedTest(name = "driver age {0} -> {1}")
    @CsvSource({"18, 1.30", "24, 1.30", "25, 1.00", "64, 1.00", "65, 1.15", "80, 1.15"})
    void driverFactorBoundaries(int age, String expected) {
        PricingResponse response = pricingService.compare(request(age, 3, 12000, 0, 1000));
        assertThat(response.riskFactors().driverFactor()).isEqualByComparingTo(expected);
    }

    @ParameterizedTest(name = "mileage {0} -> {1}")
    @CsvSource({"0, 0.90", "7500, 0.90", "7501, 1.00", "15000, 1.00", "15001, 1.10", "25000, 1.10",
            "25001, 1.20", "50000, 1.20"})
    void mileageFactorBoundaries(int mileage, String expected) {
        PricingResponse response = pricingService.compare(request(30, 3, mileage, 0, 1000));
        assertThat(response.riskFactors().mileageFactor()).isEqualByComparingTo(expected);
    }

    @ParameterizedTest(name = "vehicle age {0} -> {1}")
    @CsvSource({"0, 1.20", "3, 1.17", "20, 1.00"})
    void vehicleFactorBoundaries(int vehicleAge, String expected) {
        PricingResponse response = pricingService.compare(request(30, vehicleAge, 12000, 0, 1000));
        assertThat(response.riskFactors().vehicleFactor()).isEqualByComparingTo(expected);
    }

    @ParameterizedTest(name = "claims {0} -> {1}")
    @CsvSource({"0, 1.00", "1, 1.20", "2, 1.40", "3, 1.60"})
    void claimsFactorValues(int claims, String expected) {
        PricingResponse response = pricingService.compare(request(30, 3, 12000, claims, 1000));
        assertThat(response.riskFactors().claimsFactor()).isEqualByComparingTo(expected);
    }

    @ParameterizedTest(name = "deductible {0} -> factor {1}")
    @CsvSource({"500, 1.00, 240.00, 120.00", "1000, 0.85, 204.00, 102.00", "2000, 0.70, 168.00, 84.00"})
    void deductibleFactors(int deductible, String factor, String collision, String comprehensive) {
        PricingResponse response = pricingService.compare(request(30, 3, 12000, 0, deductible));
        assertThat(response.deductibleFactor()).isEqualByComparingTo(factor);
        assertThat(response.standard().collision()).isEqualTo(dec(collision));
        assertThat(response.enhanced().comprehensive()).isEqualTo(dec(comprehensive));
        assertThat(response.basic().annualTotal()).isEqualTo(dec("702.00"));
    }

    @Test
    void basicPackageHasNoDeductible() {
        PricingResponse response = pricingService.compare(request(30, 3, 12000, 0, 2000));
        assertThat(response.basic().deductible()).isNull();
        assertThat(response.basic().deductibleApplicable()).isFalse();
    }

    @Test
    void liabilityIsRoundedOnlyAtTheEnd() {
        // 600 * 1.30 * 1.10 * 1.40 * 1.12 = 1345.344 -> 1345.34
        PricingResponse response = pricingService.compare(request(20, 8, 20000, 2, 500));
        assertThat(response.basic().liability()).isEqualTo(dec("1345.34"));
        assertThat(response.enhanced().annualTotal()).isEqualTo(dec("1705.34"));
    }

    @Test
    void publicHelpersUseActiveConfiguration() {
        assertThat(pricingService.calculateLiability(30, 3, 12000, 0)).isEqualTo(dec("702.00"));
        assertThat(pricingService.calculateCollision(1000)).isEqualTo(dec("204.00"));
        assertThat(pricingService.calculateComprehensive(1000)).isEqualTo(dec("102.00"));
    }

    @ParameterizedTest(name = "{5}")
    @CsvSource({
            "17, 3, 12000, 0, 1000, driver_age must be between 18 and 80",
            "81, 3, 12000, 0, 1000, driver_age must be between 18 and 80",
            "30, -1, 12000, 0, 1000, vehicle_age must be between 0 and 20",
            "30, 21, 12000, 0, 1000, vehicle_age must be between 0 and 20",
            "30, 3, -1, 0, 1000, annual_mileage must be between 0 and 50000",
            "30, 3, 50001, 0, 1000, annual_mileage must be between 0 and 50000",
            "30, 3, 12000, -1, 1000, prior_claims must be between 0 and 3",
            "30, 3, 12000, 4, 1000, prior_claims must be between 0 and 3",
            "30, 3, 12000, 0, 750, comparison_deductible must be one of the configured values"})
    void outOfRangeInputsAreRejected(int driver, int vehicle, int mileage, int claims, int deductible,
                                     String message) {
        assertThatThrownBy(() -> pricingService.compare(request(driver, vehicle, mileage, claims, deductible)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage(message);
    }

    @Test
    void missingValuesAreRejected() {
        assertThatThrownBy(() -> pricingService.compare(null))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Request body is required");
        assertThatThrownBy(() -> pricingService.compare(new PricingRequest(null, 3, 12000, 0, 1000)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("driver_age is required");
        assertThatThrownBy(() -> pricingService.compare(new PricingRequest(30, 3, 12000, 0, null)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("comparison_deductible is required");
    }

    @Test
    void missingActiveConfigurationIsAnIllegalState() {
        PricingService withoutConfig = new PricingService(new QuoteConfigService(null) {
            @Override
            public Optional<ActiveConfiguration> findActiveConfiguration() {
                return Optional.empty();
            }
        });
        assertThatThrownBy(() -> withoutConfig.compare(request(30, 3, 12000, 0, 1000)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("No active rate configuration is available");
    }

    @Test
    void configurationKeepsDecimalScale() {
        Object driverBands = TrainingRateConfig.activeConfiguration().config().get("driver_factors");
        assertThat(driverBands.toString()).contains("1.30");
    }
}
