package com.example.javabackend.service;

import com.example.javabackend.dto.DuplicateQuoteResponse;
import com.example.javabackend.dto.PricingRequest;
import com.example.javabackend.dto.PricingResponse;
import com.example.javabackend.dto.SaveQuoteRequest;
import com.example.javabackend.dto.SavedQuoteResponse;
import com.example.javabackend.dto.SavedQuoteResponse.Snapshot;
import com.example.javabackend.dto.SavedQuoteResponse.StoredTotals;
import com.example.javabackend.enums.PackageType;
import com.example.javabackend.repository.JdbcSavedQuoteRepository;
import com.example.javabackend.repository.JdbcSavedQuoteRepository.Row;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Objects;

/** Saves immutable quotes and reads them back without ever recalculating historical prices. */
@Service
public class SavedQuoteService {

    static final int SNAPSHOT_SCHEMA_VERSION = 1;
    static final int MAX_QUOTE_NAME_LENGTH = 100;
    static final String COPY_SUFFIX = " (copy)";

    static final String WARNING_BREAKDOWN_UNAVAILABLE =
            "Historical breakdown unavailable. Showing stored totals and inputs; prices have not been recalculated.";
    static final String WARNING_METADATA_INCOMPLETE =
            "Historical snapshot metadata is incomplete. Stored prices are shown unchanged.";

    private final JdbcSavedQuoteRepository repository;
    private final PricingService pricingService;
    private final ObjectMapper objectMapper;

    public SavedQuoteService(JdbcSavedQuoteRepository repository, PricingService pricingService,
                             ObjectMapper objectMapper) {
        this.repository = repository;
        this.pricingService = pricingService;
        this.objectMapper = objectMapper;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public SavedQuoteResponse save(SaveQuoteRequest request) {
        long customerId = currentCustomerId();

        if (request == null || request.pricingInputs() == null || request.selectedPackage() == null
                || request.saveRequestKey() == null) {
            throw new IllegalArgumentException("pricingInputs, selectedPackage, and saveRequestKey are required");
        }
        String quoteName = request.quoteName() == null ? null : request.quoteName().strip();
        if (quoteName == null || quoteName.isEmpty() || quoteName.length() > MAX_QUOTE_NAME_LENGTH) {
            throw new IllegalArgumentException("quoteName must contain 1 to 100 characters");
        }
        SaveQuoteRequest normalized = new SaveQuoteRequest(
                quoteName, request.saveRequestKey(), request.selectedPackage(), request.pricingInputs());

        var existing = repository.findByCustomerAndKey(customerId, normalized.saveRequestKey());
        if (existing.isPresent()) {
            return replay(existing.get(), normalized);
        }

        // Never trust client prices: always price on the server.
        PricingResponse comparison = pricingService.compare(normalized.pricingInputs());
        long rateConfigurationId = repository.findRateConfigurationId(comparison.rateVersion())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "The calculated rate version is not configured for saving quotes"));

        Snapshot snapshot = new Snapshot(SNAPSHOT_SCHEMA_VERSION, normalized.pricingInputs(),
                normalized.selectedPackage(), comparison);
        String snapshotJson = objectMapper.writeValueAsString(snapshot);

        var inserted = repository.insert(customerId, normalized, rateConfigurationId, comparison, snapshotJson);
        if (inserted.isPresent()) {
            return toResponse(inserted.get());
        }
        Row winner = repository.findByCustomerAndKey(customerId, normalized.saveRequestKey())
                .orElseThrow(() -> new IllegalStateException("Conflicting saved quote could not be read"));
        return replay(winner, normalized);
    }

    @Transactional(readOnly = true)
    public SavedQuoteResponse get(long id) {
        long customerId = currentCustomerId();
        Row row = repository.findOwnedById(customerId, id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quote not found"));
        return toResponse(row);
    }

    @Transactional(readOnly = true)
    public List<SavedQuoteResponse> list() {
        long customerId = currentCustomerId();
        return repository.findAllOwned(customerId).stream().map(this::toResponse).toList();
    }

    /** Builds an unsaved draft from a saved quote, priced at current rates. Nothing is written. */
    @Transactional(readOnly = true)
    public DuplicateQuoteResponse duplicate(long id) {
        SavedQuoteResponse original = get(id);
        PricingRequest inputs = original.snapshot().inputs();
        PackageType selectedPackage = original.snapshot().selectedPackage();
        PricingResponse comparison = pricingService.compare(inputs);
        return new DuplicateQuoteResponse(copyName(original.quoteName()), selectedPackage, inputs, comparison);
    }

    static String copyName(String name) {
        int maxBaseLength = MAX_QUOTE_NAME_LENGTH - COPY_SUFFIX.length();
        String base = name;
        if (base.length() > maxBaseLength) {
            int cut = maxBaseLength;
            if (Character.isHighSurrogate(base.charAt(cut - 1))) {
                cut--;
            }
            base = base.substring(0, cut);
        }
        return base + COPY_SUFFIX;
    }

    private SavedQuoteResponse replay(Row row, SaveQuoteRequest request) {
        boolean samePayload = Objects.equals(row.quoteName(), request.quoteName())
                && row.selectedPackage() == request.selectedPackage()
                && Objects.equals(row.pricingInputs(), request.pricingInputs());
        if (!samePayload) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Save request key was already used with a different payload");
        }
        return toResponse(row);
    }

    private long currentCustomerId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }
        return repository.findCustomerIdByUsername(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required"));
    }

    /** Builds the response from stored data only; historical prices are never recalculated. */
    private SavedQuoteResponse toResponse(Row row) {
        Snapshot stored = parseSnapshot(row.snapshotJson());
        Snapshot snapshot;

        if (stored.comparison() == null) {
            if (row.rateVersion() == null || row.basicTotal() == null || row.standardTotal() == null
                    || row.enhancedTotal() == null) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "Stored quote totals are missing. Historical prices cannot be recovered without the original data.");
            }
            snapshot = new Snapshot(
                    stored.schemaVersion(),
                    row.pricingInputs(),
                    row.selectedPackage(),
                    null,
                    new StoredTotals(row.rateVersion(), row.basicTotal(), row.standardTotal(), row.enhancedTotal()),
                    WARNING_BREAKDOWN_UNAVAILABLE);
        } else {
            requireCompleteComparison(stored.comparison());
            if (stored.schemaVersion() == null || stored.inputs() == null || stored.selectedPackage() == null) {
                snapshot = new Snapshot(
                        stored.schemaVersion(),
                        stored.inputs() != null ? stored.inputs() : row.pricingInputs(),
                        stored.selectedPackage() != null ? stored.selectedPackage() : row.selectedPackage(),
                        stored.comparison(),
                        null,
                        WARNING_METADATA_INCOMPLETE);
            } else {
                snapshot = stored;
            }
        }

        return new SavedQuoteResponse(row.id(), row.quoteReference(), row.quoteName(), row.selectedPackage(),
                row.createdAt(), snapshot);
    }

    private Snapshot parseSnapshot(String json) {
        Snapshot snapshot;
        try {
            snapshot = json == null ? null : objectMapper.readValue(json, Snapshot.class);
        } catch (JacksonException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Stored quote snapshot is invalid. Historical prices have not been recalculated.", ex);
        }
        if (snapshot == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Stored quote snapshot is missing. Historical prices have not been recalculated.");
        }
        return snapshot;
    }

    private static void requireCompleteComparison(PricingResponse comparison) {
        boolean complete = comparison.rateVersion() != null
                && comparison.basic() != null && comparison.basic().annualTotal() != null
                && comparison.standard() != null && comparison.standard().annualTotal() != null
                && comparison.enhanced() != null && comparison.enhanced().annualTotal() != null;
        if (!complete) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Stored quote comparison is incomplete. Historical prices have not been recalculated.");
        }
    }
}
