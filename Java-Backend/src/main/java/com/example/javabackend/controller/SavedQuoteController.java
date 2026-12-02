package com.example.javabackend.controller;

import com.example.javabackend.dto.DuplicateQuoteResponse;
import com.example.javabackend.dto.SaveQuoteRequest;
import com.example.javabackend.dto.SavedQuoteResponse;
import com.example.javabackend.service.SavedQuoteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/quotes")
public class SavedQuoteController {

    private final SavedQuoteService savedQuoteService;

    public SavedQuoteController(SavedQuoteService savedQuoteService) {
        this.savedQuoteService = savedQuoteService;
    }

    /** Validated in the service so idempotent replays and prices are handled in one place. */
    @PostMapping
    public ResponseEntity<SavedQuoteResponse> save(@RequestBody SaveQuoteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(savedQuoteService.save(request));
    }

    @GetMapping
    public List<SavedQuoteResponse> list() {
        return savedQuoteService.list();
    }

    @GetMapping("/{id}")
    public SavedQuoteResponse get(@PathVariable long id) {
        return savedQuoteService.get(id);
    }

    @PostMapping("/{id}/duplicate")
    public DuplicateQuoteResponse duplicate(@PathVariable long id) {
        return savedQuoteService.duplicate(id);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleUnreadable(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Request body must contain valid JSON, a UUID saveRequestKey, and whole-number pricing inputs."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> handleResponseStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode())
                .body(ProblemDetail.forStatusAndDetail(ex.getStatusCode(), ex.getReason()));
    }
}
