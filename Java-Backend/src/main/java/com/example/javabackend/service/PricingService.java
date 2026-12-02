package com.example.javabackend.service;

import com.example.javabackend.dto.PricingRequest;
import com.example.javabackend.dto.PricingResponse;
import com.example.javabackend.dto.PricingResponse.PackageBreakdown;
import com.example.javabackend.dto.PricingResponse.RiskFactors;
import com.example.javabackend.enums.PackageType;
import com.example.javabackend.service.QuoteConfigService.ActiveConfiguration;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Prices BASIC, STANDARD and ENHANCED packages. Every rule (base premium, factor bands, formulas,
 * add-on costs, deductible factors and rounding) is read from the active rate configuration.
 */
@Service
public class PricingService {

    private static final Pattern CLAIMS_FORMULA = Pattern.compile(
            "^\\s*([0-9]+(?:\\.[0-9]+)?)\\s*\\+\\s*\\(([0-9]+(?:\\.[0-9]+)?)\\s*\\*\\s*claims_count\\)\\s*$");
    private static final Pattern VEHICLE_AGE_FORMULA = Pattern.compile(
            "^\\s*([0-9]+(?:\\.[0-9]+)?)\\s*\\+\\s*\\(\\(([0-9]+(?:\\.[0-9]+)?)\\s*-\\s*vehicle_age_years\\)"
                    + "\\s*\\*\\s*([0-9]+(?:\\.[0-9]+)?)\\)\\s*$");
    private static final Pattern ROUNDING_POLICY = Pattern.compile("^([A-Z_]+)_([0-9]+)_DECIMALS$");

    private static final BigDecimal ZERO = new BigDecimal("0.00");

    private final QuoteConfigService quoteConfigService;

    public PricingService(QuoteConfigService quoteConfigService) {
        this.quoteConfigService = quoteConfigService;
    }

    public PricingResponse compare(PricingRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }
        ActiveConfiguration active = activeConfiguration();
        Map<String, Object> config = active.config();

        int driverAge = requireRange(request.driverAge(), "driver_age", 18, 80);
        int vehicleAge = requireRange(request.vehicleAge(), "vehicle_age", 0, 20);
        int annualMileage = requireRange(request.annualMileage(), "annual_mileage", 0, 50000);
        int priorClaims = requireRange(request.priorClaims(), "prior_claims", 0, 3);
        if (request.comparisonDeductible() == null) {
            throw new IllegalArgumentException("comparison_deductible is required");
        }
        int deductible = request.comparisonDeductible();
        BigDecimal deductibleFactor = deductibleFactor(config, deductible);

        BigDecimal driverFactor = bandFactor(config, "driver_factors", "age_min", "age_max", driverAge);
        BigDecimal mileageFactor = bandFactor(config, "mileage_factors", "mileage_min", "mileage_max", annualMileage);
        BigDecimal claimsFactor = claimsFactor(config, priorClaims);
        BigDecimal vehicleFactor = vehicleFactor(config, vehicleAge);

        BigDecimal liability = liability(config, driverFactor, mileageFactor, claimsFactor, vehicleFactor);
        BigDecimal collision = collision(config, deductibleFactor);
        BigDecimal comprehensive = comprehensive(config, deductibleFactor);

        PackageBreakdown basic = breakdown(config, PackageType.BASIC, liability, ZERO, ZERO, null);
        PackageBreakdown standard = breakdown(config, PackageType.STANDARD, liability, collision, ZERO, deductible);
        PackageBreakdown enhanced = breakdown(config, PackageType.ENHANCED, liability, collision, comprehensive,
                deductible);

        Object period = config.get("period");
        String periodText = period == null ? "annual" : period.toString();

        return new PricingResponse(
                active.versionCode(),
                active.currency(),
                periodText.toUpperCase(Locale.ROOT),
                new RiskFactors(driverFactor, mileageFactor, claimsFactor, vehicleFactor),
                deductible,
                deductibleFactor,
                basic,
                standard,
                enhanced);
    }

    /** Adjusted liability premium using the active configuration. */
    public BigDecimal calculateLiability(int driverAge, int vehicleAge, int annualMileage, int priorClaims) {
        Map<String, Object> config = activeConfiguration().config();
        requireRange(driverAge, "driver_age", 18, 80);
        requireRange(vehicleAge, "vehicle_age", 0, 20);
        requireRange(annualMileage, "annual_mileage", 0, 50000);
        requireRange(priorClaims, "prior_claims", 0, 3);
        return liability(config,
                bandFactor(config, "driver_factors", "age_min", "age_max", driverAge),
                bandFactor(config, "mileage_factors", "mileage_min", "mileage_max", annualMileage),
                claimsFactor(config, priorClaims),
                vehicleFactor(config, vehicleAge));
    }

    /** Collision add-on for the given deductible using the active configuration. */
    public BigDecimal calculateCollision(int deductible) {
        Map<String, Object> config = activeConfiguration().config();
        return collision(config, deductibleFactor(config, deductible));
    }

    /** Comprehensive add-on for the given deductible using the active configuration. */
    public BigDecimal calculateComprehensive(int deductible) {
        Map<String, Object> config = activeConfiguration().config();
        return comprehensive(config, deductibleFactor(config, deductible));
    }

    private ActiveConfiguration activeConfiguration() {
        return quoteConfigService.findActiveConfiguration()
                .orElseThrow(() -> new IllegalStateException("No active rate configuration is available"));
    }

    private static int requireRange(Integer value, String field, int min, int max) {
        if (value == null) {
            throw new IllegalArgumentException(field + " is required");
        }
        if (value < min || value > max) {
            throw new IllegalArgumentException(field + " must be between " + min + " and " + max);
        }
        return value;
    }

    private static BigDecimal liability(Map<String, Object> config, BigDecimal driverFactor, BigDecimal mileageFactor,
                                        BigDecimal claimsFactor, BigDecimal vehicleFactor) {
        BigDecimal raw = decimal(required(config, "base_premium"), "base_premium")
                .multiply(driverFactor)
                .multiply(mileageFactor)
                .multiply(claimsFactor)
                .multiply(vehicleFactor);
        return round(raw, roundingPolicy(config, "liability_premium"));
    }

    private static BigDecimal collision(Map<String, Object> config, BigDecimal deductibleFactor) {
        BigDecimal cost = decimal(required(packageConfig(config, PackageType.STANDARD), "collision_cost"),
                "collision_cost");
        return round(cost.multiply(deductibleFactor), roundingPolicy(config, "addon"));
    }

    private static BigDecimal comprehensive(Map<String, Object> config, BigDecimal deductibleFactor) {
        BigDecimal cost = decimal(required(packageConfig(config, PackageType.ENHANCED), "comprehensive_cost"),
                "comprehensive_cost");
        return round(cost.multiply(deductibleFactor), roundingPolicy(config, "addon"));
    }

    private static PackageBreakdown breakdown(Map<String, Object> config, PackageType type, BigDecimal liability,
                                              BigDecimal collision, BigDecimal comprehensive, Integer deductible) {
        Object applies = packageConfig(config, type).get("deductible_applies");
        if (!(applies instanceof Boolean deductibleApplies)) {
            throw new IllegalStateException(
                    "Active rate configuration is missing packages." + type.name() + ".deductible_applies");
        }
        BigDecimal total = round(liability.add(collision).add(comprehensive), roundingPolicy(config, "package_total"));
        return new PackageBreakdown(type, liability, collision, comprehensive, deductibleApplies, deductible, total);
    }

    private static BigDecimal deductibleFactor(Map<String, Object> config, int deductible) {
        Map<String, Object> factors = map(required(config, "deductible_factors"), "deductible_factors");
        Object factor = factors.get(String.valueOf(deductible));
        if (factor == null) {
            throw new IllegalArgumentException("comparison_deductible must be one of the configured values");
        }
        return decimal(factor, "deductible_factors");
    }

    private static BigDecimal bandFactor(Map<String, Object> config, String key, String minKey, String maxKey,
                                         int value) {
        Object bandsValue = config.get(key);
        if (!(bandsValue instanceof List<?> bands)) {
            throw new IllegalStateException("Active rate configuration is missing " + key);
        }
        BigDecimal target = BigDecimal.valueOf(value);
        for (Object bandValue : bands) {
            Map<String, Object> band = map(bandValue, key);
            BigDecimal min = decimal(required(band, minKey), key);
            BigDecimal max = decimal(required(band, maxKey), key);
            if (min.compareTo(target) <= 0 && target.compareTo(max) <= 0) {
                return decimal(required(band, "factor"), key);
            }
        }
        throw new IllegalArgumentException("No configured pricing factor for value " + value);
    }

    private static BigDecimal claimsFactor(Map<String, Object> config, int claims) {
        Matcher matcher = CLAIMS_FORMULA.matcher(String.valueOf(required(config, "claims_factor_formula")));
        if (!matcher.matches()) {
            throw new IllegalStateException("Active rate configuration has an unsupported claims formula");
        }
        BigDecimal a = new BigDecimal(matcher.group(1));
        BigDecimal b = new BigDecimal(matcher.group(2));
        return a.add(b.multiply(BigDecimal.valueOf(claims)));
    }

    private static BigDecimal vehicleFactor(Map<String, Object> config, int vehicleAge) {
        Matcher matcher = VEHICLE_AGE_FORMULA.matcher(String.valueOf(required(config, "vehicle_age_formula")));
        if (!matcher.matches()) {
            throw new IllegalStateException("Active rate configuration has an unsupported vehicle age formula");
        }
        BigDecimal a = new BigDecimal(matcher.group(1));
        BigDecimal b = new BigDecimal(matcher.group(2));
        BigDecimal c = new BigDecimal(matcher.group(3));
        return a.add(b.subtract(BigDecimal.valueOf(vehicleAge)).multiply(c));
    }

    private static Map<String, Object> packageConfig(Map<String, Object> config, PackageType type) {
        Map<String, Object> packages = map(required(config, "packages"), "packages");
        return map(required(packages, type.name()), "packages." + type.name());
    }

    private static Rounding roundingPolicy(Map<String, Object> config, String key) {
        Map<String, Object> rounding = map(required(config, "rounding"), "rounding");
        String policy = String.valueOf(required(rounding, key));
        Matcher matcher = ROUNDING_POLICY.matcher(policy);
        if (!matcher.matches()) {
            throw new IllegalStateException("Active rate configuration has an unsupported rounding policy " + policy);
        }
        try {
            return new Rounding(RoundingMode.valueOf(matcher.group(1)), Integer.parseInt(matcher.group(2)));
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("Active rate configuration has an unsupported rounding policy " + policy,
                    ex);
        }
    }

    private static BigDecimal round(BigDecimal value, Rounding rounding) {
        return value.setScale(rounding.scale(), rounding.mode());
    }

    private static Object required(Map<String, Object> source, String key) {
        Object value = source.get(key);
        if (value == null) {
            throw new IllegalStateException("Active rate configuration is missing " + key);
        }
        return value;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value, String key) {
        if (!(value instanceof Map<?, ?>)) {
            throw new IllegalStateException("Active rate configuration is missing " + key);
        }
        return (Map<String, Object>) value;
    }

    /** Converts a configuration value to BigDecimal without passing through double. */
    static BigDecimal decimal(Object value, String key) {
        if (value instanceof BigDecimal decimal) {
            return decimal;
        }
        if (value instanceof Number number) {
            return new BigDecimal(number.toString());
        }
        if (value instanceof String text) {
            try {
                return new BigDecimal(text.trim());
            } catch (NumberFormatException ex) {
                throw new IllegalStateException("Active rate configuration has a non-numeric " + key, ex);
            }
        }
        throw new IllegalStateException("Active rate configuration has a non-numeric " + key);
    }

    private record Rounding(RoundingMode mode, int scale) {
    }
}
