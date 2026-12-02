package com.example.javabackend.controller;

import com.example.javabackend.repository.CustomerAccountRepository;
import com.example.javabackend.security.SecurityConfig;
import com.example.javabackend.service.PricingService;
import com.example.javabackend.service.QuoteConfigService;
import com.example.javabackend.service.TrainingRateConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PricingController.class)
@Import({SecurityConfig.class, PricingService.class})
class PricingControllerTest {

    private static final String BENCHMARK = """
            {"driverAge":30,"vehicleAge":3,"annualMileage":12000,"priorClaims":0,"comparisonDeductible":1000}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private QuoteConfigService quoteConfigService;

    @MockitoBean
    private CustomerAccountRepository customerAccountRepository;

    @BeforeEach
    void stubConfiguration() {
        when(quoteConfigService.findActiveConfiguration())
                .thenReturn(Optional.of(TrainingRateConfig.activeConfiguration()));
    }

    @Test
    void benchmarkQuoteReturnsAllPackages() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BENCHMARK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rateVersion").value("TRAINING-1"))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.period").value("ANNUAL"))
                .andExpect(jsonPath("$.comparisonDeductible").value(1000))
                .andExpect(jsonPath("$.deductibleFactor").value(0.85))
                .andExpect(jsonPath("$.riskFactors.vehicleFactor").value(1.17))
                .andExpect(jsonPath("$.basic.packageType").value("BASIC"))
                .andExpect(jsonPath("$.basic.annualTotal").value(702.00))
                .andExpect(jsonPath("$.basic.deductible").isEmpty())
                .andExpect(jsonPath("$.basic.deductibleApplicable").value(false))
                .andExpect(jsonPath("$.standard.collision").value(204.00))
                .andExpect(jsonPath("$.standard.annualTotal").value(906.00))
                .andExpect(jsonPath("$.enhanced.comprehensive").value(102.00))
                .andExpect(jsonPath("$.enhanced.annualTotal").value(1008.00));
    }

    @Test
    void acceptsSnakeCaseBody() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"driver_age":30,"vehicle_age":3,"annual_mileage":12000,"prior_claims":0,"comparison_deductible":1000}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enhanced.annualTotal").value(1008.00));
    }

    @Test
    void invalidValuesReturnCamelCaseFieldErrors() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"driverAge":17,"vehicleAge":21,"annualMileage":60000,"priorClaims":null,"comparisonDeductible":750}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Invalid risk details"))
                .andExpect(jsonPath("$.fieldErrors.driverAge").value("Driver age must be between 18 and 80"))
                .andExpect(jsonPath("$.fieldErrors.vehicleAge").value("Vehicle age must be between 0 and 20"))
                .andExpect(jsonPath("$.fieldErrors.annualMileage").value("Annual mileage must be between 0 and 50000"))
                .andExpect(jsonPath("$.fieldErrors.priorClaims").value("Prior claims is required"))
                .andExpect(jsonPath("$.fieldErrors.comparisonDeductible")
                        .value("Comparison deductible must be 500, 1000, or 2000"));
    }

    @Test
    void stringValueIsRejected() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"driverAge":"30","vehicleAge":3,"annualMileage":12000,"priorClaims":0,"comparisonDeductible":1000}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Invalid details"))
                .andExpect(jsonPath("$.fieldErrors.driverAge").value("Driver age must be a whole non-negative number"));
    }

    @Test
    void decimalValueIsRejected() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"driverAge":30,"vehicleAge":3,"annualMileage":12000.5,"priorClaims":0,"comparisonDeductible":1000}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.annualMileage")
                        .value("Annual mileage must be a whole non-negative number"));
    }

    @Test
    void malformedJsonIsRejected() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"driverAge\":30,"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST_BODY"))
                .andExpect(jsonPath("$.message")
                        .value("Request body contains malformed JSON or an invalid field value"));
    }

    @Test
    void unauthenticatedRequestReturns401() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BENCHMARK))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(jsonPath("$.message").value("Authentication is required"));
    }

    @Test
    void missingCsrfTokenReturns403() throws Exception {
        mockMvc.perform(post("/api/pricing/compare")
                        .with(user("alice.training"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BENCHMARK))
                .andExpect(status().isForbidden());
    }
}
