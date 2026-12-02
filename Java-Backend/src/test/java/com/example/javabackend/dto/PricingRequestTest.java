package com.example.javabackend.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PricingRequestTest {

    private static ValidatorFactory factory;
    private static Validator validator;
    private final ObjectMapper mapper = JsonMapper.builder().build();

    @BeforeAll
    static void setUpValidator() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        factory.close();
    }

    private static PricingRequest valid() {
        return new PricingRequest(30, 3, 12000, 0, 1000);
    }

    private static PricingRequest with(String field, Integer value) {
        PricingRequest r = valid();
        return switch (field) {
            case "driverAge" -> new PricingRequest(value, r.vehicleAge(), r.annualMileage(), r.priorClaims(),
                    r.comparisonDeductible());
            case "vehicleAge" -> new PricingRequest(r.driverAge(), value, r.annualMileage(), r.priorClaims(),
                    r.comparisonDeductible());
            case "annualMileage" -> new PricingRequest(r.driverAge(), r.vehicleAge(), value, r.priorClaims(),
                    r.comparisonDeductible());
            case "priorClaims" -> new PricingRequest(r.driverAge(), r.vehicleAge(), r.annualMileage(), value,
                    r.comparisonDeductible());
            case "comparisonDeductible" -> new PricingRequest(r.driverAge(), r.vehicleAge(), r.annualMileage(),
                    r.priorClaims(), value);
            default -> throw new IllegalArgumentException(field);
        };
    }

    private static Set<ConstraintViolation<PricingRequest>> validate(PricingRequest request) {
        return validator.validate(request);
    }

    @Test
    void validRequestHasNoViolations() {
        assertThat(validate(valid())).isEmpty();
    }

    @ParameterizedTest(name = "{0} = {1} is valid")
    @CsvSource({"driverAge, 18", "driverAge, 80", "vehicleAge, 0", "vehicleAge, 20", "annualMileage, 0",
            "annualMileage, 50000", "priorClaims, 0", "priorClaims, 3", "comparisonDeductible, 500",
            "comparisonDeductible, 2000"})
    void boundaryValuesAreValid(String field, int value) {
        assertThat(validate(with(field, value))).isEmpty();
    }

    @ParameterizedTest(name = "{0} = {1} is rejected")
    @CsvSource({"driverAge, 17", "driverAge, 81", "vehicleAge, -1", "vehicleAge, 21", "annualMileage, -1",
            "annualMileage, 50001", "priorClaims, -1", "priorClaims, 4", "comparisonDeductible, 499",
            "comparisonDeductible, 750", "comparisonDeductible, 2001"})
    void outOfRangeValuesAreRejected(String field, int value) {
        Set<ConstraintViolation<PricingRequest>> violations = validate(with(field, value));
        assertThat(violations).hasSize(1);
        assertThat(violations.iterator().next().getPropertyPath().toString()).isEqualTo(field);
    }

    @ParameterizedTest(name = "{0} = null is rejected")
    @ValueSource(strings = {"driverAge", "vehicleAge", "annualMileage", "priorClaims", "comparisonDeductible"})
    void nullValuesAreRejected(String field) {
        Set<ConstraintViolation<PricingRequest>> violations = validate(with(field, null));
        assertThat(violations).hasSize(1);
        ConstraintViolation<PricingRequest> violation = violations.iterator().next();
        assertThat(violation.getPropertyPath().toString()).isEqualTo(field);
        assertThat(violation.getConstraintDescriptor().getAnnotation().annotationType().getSimpleName())
                .isEqualTo("NotNull");
    }

    @Test
    void acceptsCamelCaseAndSnakeCaseInput() {
        PricingRequest camel = mapper.readValue("""
                {"driverAge":30,"vehicleAge":3,"annualMileage":12000,"priorClaims":0,"comparisonDeductible":1000}
                """, PricingRequest.class);
        PricingRequest snake = mapper.readValue("""
                {"driver_age":30,"vehicle_age":3,"annual_mileage":12000,"prior_claims":0,"comparison_deductible":1000}
                """, PricingRequest.class);
        assertThat(camel).isEqualTo(valid());
        assertThat(snake).isEqualTo(valid());
    }

    @Test
    void serializesAsSnakeCase() {
        String json = mapper.writeValueAsString(valid());
        assertThat(json).contains("\"driver_age\":30", "\"comparison_deductible\":1000");
    }

    @ParameterizedTest(name = "driverAge {0} is rejected by strict parsing")
    @ValueSource(strings = {"\"30\"", "30.5", "true"})
    void strictIntegerParsingRejectsCoercion(String rawValue) {
        String json = "{\"driverAge\":" + rawValue
                + ",\"vehicleAge\":3,\"annualMileage\":12000,\"priorClaims\":0,\"comparisonDeductible\":1000}";
        assertThatThrownBy(() -> mapper.readValue(json, PricingRequest.class))
                .isInstanceOf(JacksonException.class)
                .hasMessageContaining("Value must be a whole-number JSON number");
    }
}
