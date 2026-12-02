package com.example.javabackend.controller;

import com.example.javabackend.dto.QuoteConfigResponse;
import com.example.javabackend.model.CustomerAccount;
import com.example.javabackend.repository.CustomerAccountRepository;
import com.example.javabackend.service.QuoteConfigService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.CookieClearingLogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CustomerController {

    private final AuthenticationProvider authenticationProvider;
    private final SecurityContextRepository securityContextRepository;
    private final CustomerAccountRepository customerAccountRepository;
    private final QuoteConfigService quoteConfigService;

    public CustomerController(AuthenticationProvider authenticationProvider,
                              SecurityContextRepository securityContextRepository,
                              CustomerAccountRepository customerAccountRepository,
                              QuoteConfigService quoteConfigService) {
        this.authenticationProvider = authenticationProvider;
        this.securityContextRepository = securityContextRepository;
        this.customerAccountRepository = customerAccountRepository;
        this.quoteConfigService = quoteConfigService;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    @PostMapping("/session")
    public ResponseEntity<Map<String, String>> signIn(@RequestBody(required = false) SignInRequest body,
                                                      HttpServletRequest request,
                                                      HttpServletResponse response) {
        if (body == null || body.username() == null || body.username().isBlank()
                || body.password() == null || body.password().isEmpty()) {
            return ResponseEntity.badRequest().body(error("INVALID_CREDENTIALS", "Username and password are required"));
        }
        try {
            Authentication authentication = authenticationProvider.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(body.username(), body.password()));
            if (request.getSession(false) != null) {
                request.changeSessionId();
            }
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, request, response);

            Map<String, String> result = new LinkedHashMap<>();
            result.put("username", authentication.getName());
            result.put("message", "Signed in");
            return ResponseEntity.ok(result);
        } catch (AuthenticationException ex) {
            SecurityContextHolder.clearContext();
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(error("INVALID_CREDENTIALS", "Username or password is incorrect"));
        }
    }

    @GetMapping("/session")
    public ResponseEntity<Map<String, String>> currentSession(Authentication authentication) {
        String displayName;
        if (authentication.getPrincipal() instanceof CustomerAccount account) {
            displayName = account.getDisplayName();
        } else {
            displayName = customerAccountRepository.findByUsername(authentication.getName())
                    .map(CustomerAccount::getDisplayName)
                    .orElse(null);
        }
        if (displayName == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(error("UNAUTHENTICATED", "Authentication is required"));
        }
        return ResponseEntity.ok(Map.of("display_name", displayName));
    }

    @DeleteMapping("/session")
    public Map<String, String> signOut(HttpServletRequest request, HttpServletResponse response,
                                       Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        new CookieClearingLogoutHandler("JSESSIONID").logout(request, response, authentication);
        return Map.of("message", "Signed out");
    }

    @GetMapping("/quote-config")
    public ResponseEntity<?> quoteConfig() {
        return quoteConfigService.findActiveConfiguration()
                .<ResponseEntity<?>>map(active -> ResponseEntity.ok(new QuoteConfigResponse(
                        active.versionCode(), active.description(), active.currency(), active.config())))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(error("ACTIVE_QUOTE_CONFIG_NOT_FOUND", "No active rate configuration is available")));
    }

    private static Map<String, String> error(String code, String message) {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("code", code);
        body.put("message", message);
        return body;
    }

    public record SignInRequest(String username, String password) {
    }
}
