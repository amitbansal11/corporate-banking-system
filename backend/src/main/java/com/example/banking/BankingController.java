package com.example.banking;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class BankingController {
    private final Map<String, Account> accounts = new LinkedHashMap<>();
    private final List<Transfer> transfers = new ArrayList<>();
    private int sequence = 1042;

    public BankingController() {
        accounts.put("operating", new Account("operating", "Operating Account", "3287", new BigDecimal("48000000")));
        accounts.put("payroll", new Account("payroll", "Payroll Account", "7641", new BigDecimal("1000000")));
    }

    @GetMapping("/accounts")
    public synchronized List<Account> accounts() { return List.copyOf(accounts.values()); }

    @GetMapping("/transfers")
    public synchronized List<Transfer> transfers() { return List.copyOf(transfers); }

    @PostMapping("/transfers")
    @ResponseStatus(HttpStatus.CREATED)
    public synchronized Transfer create(@Valid @RequestBody NewTransfer input) {
        if (!accounts.containsKey(input.fromAccountId()) || !accounts.containsKey(input.toAccountId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid account");
        if (input.fromAccountId().equals(input.toAccountId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source and destination must differ");
        if (!List.of("maker", "checker").contains(input.makerId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid demo user");
        if (input.amount().compareTo(accounts.get(input.fromAccountId()).balance()) > 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount exceeds demo balance");
        Transfer transfer = new Transfer(UUID.randomUUID().toString(), "TRF-" + sequence++, input.fromAccountId(),
            input.toAccountId(), input.amount(), input.purpose(), input.makerId(), "PENDING_APPROVAL", Instant.now());
        transfers.add(0, transfer);
        return transfer;
    }

    @PostMapping("/transfers/{id}/decision")
    public synchronized Transfer decide(@PathVariable String id, @Valid @RequestBody Decision decision) {
        Transfer current = transfers.stream().filter(t -> t.id().equals(id)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transfer not found"));
        if (!List.of("maker", "checker").contains(decision.checkerId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid demo user");
        if (current.makerId().equals(decision.checkerId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Maker cannot approve their own transfer");
        if (!current.status().equals("PENDING_APPROVAL"))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Transfer already decided");
        if (!List.of("APPROVE", "REJECT").contains(decision.action()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid decision");
        Transfer updated = new Transfer(current.id(), current.reference(), current.fromAccountId(), current.toAccountId(),
            current.amount(), current.purpose(), current.makerId(),
            decision.action().equals("APPROVE") ? "APPROVED" : "REJECTED", current.createdAt());
        transfers.set(transfers.indexOf(current), updated);
        return updated;
    }

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> validationError() { return Map.of("message", "Please provide valid transfer details"); }

    @ExceptionHandler(ResponseStatusException.class)
    public org.springframework.http.ResponseEntity<Map<String, String>> error(ResponseStatusException e) {
        return org.springframework.http.ResponseEntity.status(e.getStatusCode())
            .body(Map.of("message", e.getReason() == null ? "Request failed" : e.getReason()));
    }

    public record Account(String id, String name, String lastFour, BigDecimal balance) {}
    public record Transfer(String id, String reference, String fromAccountId, String toAccountId,
                           BigDecimal amount, String purpose, String makerId, String status, Instant createdAt) {}
    public record NewTransfer(@NotBlank String fromAccountId, @NotBlank String toAccountId,
                              @NotNull @DecimalMin("0.01") BigDecimal amount, @NotBlank String purpose,
                              @NotBlank String makerId) {}
    public record Decision(@NotBlank String checkerId, @NotBlank String action) {}
}
