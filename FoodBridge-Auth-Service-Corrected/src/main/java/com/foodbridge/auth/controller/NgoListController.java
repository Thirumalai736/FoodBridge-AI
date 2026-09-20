package com.foodbridge.auth.controller;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ngos")
public class NgoListController {

    private final AppUserRepository repository;

    public NgoListController(AppUserRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<?> getAllNgos() {

        List<AppUser> ngos = repository.findAll()
                .stream()
                .filter(user -> user.getRole() == Role.NGO)
                .toList();

        List<Map<String, Object>> response = ngos.stream()
                .map(ngo -> Map.<String, Object>of(
                        "id", ngo.getId(),
                        "username", ngo.getUsername(),
                        "fullName", ngo.getFullName(),
                        "email", ngo.getEmail(),
                        "phone", ngo.getPhone(),
                        "organizationName",
                        ngo.getOrganizationName() == null
                                ? "" : ngo.getOrganizationName(),
                        "registrationNumber",
                        ngo.getRegistrationNumber() == null
                                ? "" : ngo.getRegistrationNumber(),
                        "address",
                        ngo.getAddress() == null
                                ? "" : ngo.getAddress(),
                        "role", ngo.getRole().name()
                ))
                .toList();

        return ResponseEntity.ok(response);
    }
}