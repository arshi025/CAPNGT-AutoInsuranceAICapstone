package com.example.javabackend.controller;

import jakarta.validation.ConstraintViolation;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import tools.jackson.core.JacksonException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Maps validation and request-body errors to the {@code {code, message, fieldErrors}} shape. */
@RestControllerAdvice
public class ApiValidationExceptionHandler {

    private static final Map<String, String> LABELS = Map.ofEntries(
            Map.entry("driverAge", "Driver age"),
            Map.entry("vehicleAge", "Vehicle age"),
            Map.entry("annualMileage", "Annual mileage"),
            Map.entry("priorClaims", "Prior claims"),
            Map.entry("comparisonDeductible", "Comparison deductible"),
            Map.entry("selectedPackage", "Selected package"),
            Map.entry("quoteName", "Quote name"),
            Map.entry("saveRequestKey", "Request key"),
            Map.entry("requestKey", "Request key"));

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            String field = toCamelCase(lastSegment(error.getField()));
            fieldErrors.putIfAbsent(field, fieldMessage(field, error));
        }
        return ResponseEntity.badRequest().body(new ApiError("VALIDATION_ERROR", "Invalid risk details", fieldErrors));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleUnreadable(HttpMessageNotReadableException ex) {
        String property = offendingProperty(ex);
        if (property != null) {
            String field = toCamelCase(property);
            Map<String, String> fieldErrors = new LinkedHashMap<>();
            fieldErrors.put(field, label(field) + " must be a whole non-negative number");
            return ResponseEntity.badRequest().body(new ApiError("VALIDATION_ERROR", "Invalid details", fieldErrors));
        }
        return ResponseEntity.badRequest().body(new ApiError("INVALID_REQUEST_BODY",
                "Request body contains malformed JSON or an invalid field value", Map.of()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ApiError("INVALID_REQUEST", ex.getMessage(), Map.of()));
    }

    private static String fieldMessage(String field, FieldError error) {
        String label = label(field);
        String code = error.getCode() == null ? "" : error.getCode();
        return switch (code) {
            case "NotNull", "NotBlank" -> label + " is required";
            case "IntegerRange" -> {
                Map<String, Object> attributes = constraintAttributes(error);
                yield label + " must be between " + attributes.get("min") + " and " + attributes.get("max");
            }
            case "AllowedIntegerValues" -> label + " must be 500, 1000, or 2000";
            case "Size" -> "quoteName".equals(field)
                    ? "Quote name must be 80 characters or fewer"
                    : label + " " + error.getDefaultMessage();
            default -> label + " " + error.getDefaultMessage();
        };
    }

    private static Map<String, Object> constraintAttributes(FieldError error) {
        try {
            ConstraintViolation<?> violation = error.unwrap(ConstraintViolation.class);
            return violation.getConstraintDescriptor().getAttributes();
        } catch (IllegalArgumentException ex) {
            return Map.of();
        }
    }

    /** Finds the last non-blank property name in the Jackson path of the root cause. */
    private static String offendingProperty(Throwable ex) {
        Throwable current = ex;
        while (current != null) {
            if (current instanceof JacksonException jackson) {
                String property = null;
                List<JacksonException.Reference> path = jackson.getPath();
                for (JacksonException.Reference reference : path) {
                    String name = reference.getPropertyName();
                    if (name != null && !name.isBlank()) {
                        property = name;
                    }
                }
                return property;
            }
            if (current.getCause() == current) {
                break;
            }
            current = current.getCause();
        }
        return null;
    }

    private static String lastSegment(String path) {
        int dot = path.lastIndexOf('.');
        return dot >= 0 ? path.substring(dot + 1) : path;
    }

    static String toCamelCase(String name) {
        if (name.indexOf('_') < 0) {
            return name;
        }
        StringBuilder builder = new StringBuilder(name.length());
        boolean upperNext = false;
        for (char c : name.toCharArray()) {
            if (c == '_') {
                upperNext = builder.length() > 0;
            } else if (upperNext) {
                builder.append(Character.toUpperCase(c));
                upperNext = false;
            } else {
                builder.append(c);
            }
        }
        return builder.toString();
    }

    private static String label(String camelField) {
        return LABELS.getOrDefault(camelField, camelField);
    }

    public record ApiError(String code, String message, Map<String, String> fieldErrors) {
    }
}
