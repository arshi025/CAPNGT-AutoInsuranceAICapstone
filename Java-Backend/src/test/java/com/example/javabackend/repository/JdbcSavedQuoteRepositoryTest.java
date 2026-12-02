package com.example.javabackend.repository;

import com.example.javabackend.support.EnabledIfDatabaseAvailable;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataAccessException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Runs against the real PostgreSQL database configured through DB_URL / DB_USERNAME / DB_PASSWORD.
 * Every test runs in a transaction that is rolled back, so no saved_quote rows are left behind
 * (the immutability trigger blocks DELETE, so rollback is the only clean-up path).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@EnabledIfDatabaseAvailable
class JdbcSavedQuoteRepositoryTest {

    private static final String ALICE = "alice.training";
    private static final String BOB = "bob.training";
    private static final String INPUTS =
            "{\"driverAge\":30,\"vehicleAge\":3,\"annualMileage\":12000,\"priorClaims\":0,\"comparisonDeductible\":1000}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private static String saveBody(String name, UUID key, String selectedPackage, String inputs) {
        return "{\"quoteName\":\"" + name + "\",\"saveRequestKey\":\"" + key + "\",\"selectedPackage\":\""
                + selectedPackage + "\",\"pricingInputs\":" + inputs + "}";
    }

    private JsonNode save(String username, String body) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/quotes")
                        .with(user(username)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private int savedQuoteCount() {
        Integer count = jdbcTemplate.queryForObject("SELECT count(*) FROM saved_quote", Integer.class);
        return count == null ? 0 : count;
    }

    @Test
    void seededCustomerCanSignInAndOut() throws Exception {
        MvcResult signIn = mockMvc.perform(post("/api/session").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice.training\",\"password\":\"Training-Alice-1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ALICE))
                .andExpect(jsonPath("$.message").value("Signed in"))
                .andReturn();
        MockHttpSession session = (MockHttpSession) signIn.getRequest().getSession(false);
        assertThat(session).isNotNull();

        mockMvc.perform(get("/api/session").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.display_name").value("Alice Example"));

        mockMvc.perform(delete("/api/session").session(session).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Signed out"));
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        mockMvc.perform(post("/api/session").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice.training\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Username or password is incorrect"));
        mockMvc.perform(post("/api/session").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\" \",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Username and password are required"));
    }

    @Test
    void quoteConfigReturnsActiveConfiguration() throws Exception {
        mockMvc.perform(get("/api/quote-config").with(user(ALICE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versionCode").value("TRAINING-1"))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.config.base_premium").value(600.00));
    }

    @Test
    void saveReturns201WithServerComputedTotals() throws Exception {
        int before = savedQuoteCount();
        JsonNode saved = save(ALICE, saveBody("  My first quote  ", UUID.randomUUID(), "STANDARD", INPUTS));

        assertThat(saved.get("id").asLong()).isPositive();
        assertThat(saved.get("quoteReference").asString()).startsWith("Q-").hasSize(20);
        assertThat(saved.get("quoteName").asString()).isEqualTo("My first quote");
        assertThat(saved.get("selectedPackage").asString()).isEqualTo("STANDARD");
        JsonNode snapshot = saved.get("snapshot");
        assertThat(snapshot.get("schemaVersion").asInt()).isEqualTo(1);
        assertThat(snapshot.get("inputs").get("driver_age").asInt()).isEqualTo(30);
        assertThat(snapshot.get("comparison").get("basic").get("annualTotal").decimalValue()).isEqualByComparingTo("702.00");
        assertThat(snapshot.get("comparison").get("standard").get("annualTotal").decimalValue()).isEqualByComparingTo("906.00");
        assertThat(snapshot.get("comparison").get("enhanced").get("annualTotal").decimalValue()).isEqualByComparingTo("1008.00");
        assertThat(savedQuoteCount()).isEqualTo(before + 1);

        var totals = jdbcTemplate.queryForMap(
                "SELECT basic_total, standard_total, enhanced_total, rate_version_code FROM saved_quote WHERE id = ?",
                saved.get("id").asLong());
        assertThat(totals.get("basic_total").toString()).isEqualTo("702.00");
        assertThat(totals.get("standard_total").toString()).isEqualTo("906.00");
        assertThat(totals.get("enhanced_total").toString()).isEqualTo("1008.00");
        assertThat(totals.get("rate_version_code")).isEqualTo("TRAINING-1");
    }

    @Test
    void sameKeyAndPayloadReplaysTheSameRow() throws Exception {
        UUID key = UUID.randomUUID();
        int before = savedQuoteCount();
        JsonNode first = save(ALICE, saveBody("Replay", key, "BASIC", INPUTS));
        JsonNode second = save(ALICE, saveBody("Replay", key, "BASIC", INPUTS));

        assertThat(second.get("id").asLong()).isEqualTo(first.get("id").asLong());
        assertThat(second.get("quoteReference").asString()).isEqualTo(first.get("quoteReference").asString());
        assertThat(savedQuoteCount()).isEqualTo(before + 1);
    }

    @Test
    void sameKeyWithDifferentPayloadReturns409() throws Exception {
        UUID key = UUID.randomUUID();
        save(ALICE, saveBody("Original", key, "BASIC", INPUTS));

        mockMvc.perform(post("/api/quotes")
                        .with(user(ALICE)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Original", key, "ENHANCED", INPUTS)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Save request key was already used with a different payload"));
    }

    @Test
    void invalidSaveRequestsReturnProblemDetails() throws Exception {
        mockMvc.perform(post("/api/quotes")
                        .with(user(ALICE)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("   ", UUID.randomUUID(), "BASIC", INPUTS)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("quoteName must contain 1 to 100 characters"));

        mockMvc.perform(post("/api/quotes")
                        .with(user(ALICE)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quoteName\":\"x\",\"saveRequestKey\":\"not-a-uuid\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(
                        "Request body must contain valid JSON, a UUID saveRequestKey, and whole-number pricing inputs."));
    }

    @Test
    void customerCannotReadAnotherCustomersQuote() throws Exception {
        JsonNode saved = save(ALICE, saveBody("Alice only", UUID.randomUUID(), "BASIC", INPUTS));
        long id = saved.get("id").asLong();

        mockMvc.perform(get("/api/quotes/{id}", id).with(user(BOB)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Quote not found"));
        mockMvc.perform(post("/api/quotes/{id}/duplicate", id).with(user(BOB)).with(csrf()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/quotes/{id}", id).with(user(ALICE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quoteName").value("Alice only"))
                .andExpect(jsonPath("$.snapshot.comparison.enhanced.annualTotal").value(1008.00));
    }

    @Test
    void listIsNewestFirstAndOwnedOnly() throws Exception {
        long older = save(ALICE, saveBody("Older", UUID.randomUUID(), "BASIC", INPUTS)).get("id").asLong();
        long newer = save(ALICE, saveBody("Newer", UUID.randomUUID(), "ENHANCED", INPUTS)).get("id").asLong();
        save(BOB, saveBody("Bob's", UUID.randomUUID(), "BASIC", INPUTS));

        MvcResult result = mockMvc.perform(get("/api/quotes").with(user(ALICE)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode list = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(list.isArray()).isTrue();
        assertThat(list.get(0).get("id").asLong()).isEqualTo(newer);
        assertThat(list.get(1).get("id").asLong()).isEqualTo(older);
        for (JsonNode quote : list) {
            assertThat(quote.get("quoteName").asString()).isNotEqualTo("Bob's");
        }
    }

    @Test
    void updateIsBlockedByTrigger() throws Exception {
        long id = save(ALICE, saveBody("Immutable", UUID.randomUUID(), "BASIC", INPUTS)).get("id").asLong();
        assertThatThrownBy(() -> jdbcTemplate.update("UPDATE saved_quote SET quote_name = 'changed' WHERE id = ?", id))
                .isInstanceOf(DataAccessException.class)
                .hasMessageContaining("saved_quote rows are immutable");
    }

    @Test
    void deleteIsBlockedByTrigger() throws Exception {
        long id = save(ALICE, saveBody("Immutable", UUID.randomUUID(), "BASIC", INPUTS)).get("id").asLong();
        assertThatThrownBy(() -> jdbcTemplate.update("DELETE FROM saved_quote WHERE id = ?", id))
                .isInstanceOf(DataAccessException.class)
                .hasMessageContaining("saved_quote rows are immutable");
    }

    @Test
    void duplicateReturnsCopyWithFreshPricesAndInsertsNothing() throws Exception {
        long id = save(ALICE, saveBody("Family car", UUID.randomUUID(), "ENHANCED", INPUTS)).get("id").asLong();
        int before = savedQuoteCount();

        mockMvc.perform(post("/api/quotes/{id}/duplicate", id).with(user(ALICE)).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quoteName").value("Family car (copy)"))
                .andExpect(jsonPath("$.selectedPackage").value("ENHANCED"))
                .andExpect(jsonPath("$.pricingInputs.driver_age").value(30))
                .andExpect(jsonPath("$.comparison.rateVersion").value("TRAINING-1"))
                .andExpect(jsonPath("$.comparison.basic.annualTotal").value(702.00))
                .andExpect(jsonPath("$.comparison.enhanced.annualTotal").value(1008.00));

        assertThat(savedQuoteCount()).isEqualTo(before);
    }

    @Test
    void databaseHealthReportsSchemaVersion() throws Exception {
        mockMvc.perform(get("/api/health/db").with(user(ALICE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schema_version").value("3"))
                .andExpect(jsonPath("$.seeded_customers").value(2));
    }
}
