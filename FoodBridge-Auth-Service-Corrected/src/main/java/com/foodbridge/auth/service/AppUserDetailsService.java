package com.foodbridge.auth.service;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.repository.AppUserRepository;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

@Service
public class AppUserDetailsService implements UserDetailsService {
    private final AppUserRepository repository;

    public AppUserDetailsService(AppUserRepository repository) {
        this.repository = repository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        AppUser user = repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));

        String roleStr = (user.getRole() != null) ? user.getRole().name() : "DONOR";
        boolean isActive = "ACTIVE".equalsIgnoreCase(user.getStatus());

        return User.withUsername(user.getEmail())
                .password(user.getPassword())
                .roles(roleStr)
                .disabled(!isActive)
                .build();
    }
}
