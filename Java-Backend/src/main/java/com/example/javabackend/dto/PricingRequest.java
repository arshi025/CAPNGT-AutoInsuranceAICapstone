package com.example.javabackend.dto;

import com.example.javabackend.validation.AllowedIntegerValues;
import com.example.javabackend.validation.IntegerRange;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotNull;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.annotation.JsonDeserialize;
import tools.jackson.databind.annotation.JsonNaming;

/**
 * Risk details used to price all three packages. Serialized as snake_case; accepts snake_case
 * and camelCase input. Values must be whole JSON numbers (no string/decimal/boolean coercion).
 */
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record PricingRequest(
        @JsonAlias("driverAge")
        @JsonDeserialize(using = PricingRequest.StrictIntegerDeserializer.class)
        @NotNull @IntegerRange(min = 18, max = 80)
        Integer driverAge,

        @JsonAlias("vehicleAge")
        @JsonDeserialize(using = PricingRequest.StrictIntegerDeserializer.class)
        @NotNull @IntegerRange(min = 0, max = 20)
        Integer vehicleAge,

        @JsonAlias("annualMileage")
        @JsonDeserialize(using = PricingRequest.StrictIntegerDeserializer.class)
        @NotNull @IntegerRange(min = 0, max = 50000)
        Integer annualMileage,

        @JsonAlias("priorClaims")
        @JsonDeserialize(using = PricingRequest.StrictIntegerDeserializer.class)
        @NotNull @IntegerRange(min = 0, max = 3)
        Integer priorClaims,

        @JsonAlias("comparisonDeductible")
        @JsonDeserialize(using = PricingRequest.StrictIntegerDeserializer.class)
        @NotNull @AllowedIntegerValues({500, 1000, 2000})
        Integer comparisonDeductible) {

    /** Accepts only JSON integer tokens; rejects "30", 30.5 and true. */
    public static class StrictIntegerDeserializer extends ValueDeserializer<Integer> {

        @Override
        public Integer deserialize(JsonParser parser, DeserializationContext context) {
            if (!parser.isExpectedNumberIntToken()) {
                return context.reportInputMismatch(Integer.class, "Value must be a whole-number JSON number");
            }
            return parser.getIntValue();
        }
    }
}
