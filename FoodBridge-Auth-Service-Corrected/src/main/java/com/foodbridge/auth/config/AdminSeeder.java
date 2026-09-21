package com.foodbridge.auth.config;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.AuthorizedNgo;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.repository.AuthorizedNgoRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class AdminSeeder implements CommandLineRunner {
    private final AppUserRepository repository;
    private final AuthorizedNgoRepository authorizedNgoRepository;
    private final PasswordEncoder encoder;
    private final JdbcTemplate jdbcTemplate;

    @org.springframework.beans.factory.annotation.Value("${app.seed.admin-email:${ADMIN_SEED_EMAIL:}}")
    private String adminSeedEmail;

    @org.springframework.beans.factory.annotation.Value("${app.seed.admin-password:${ADMIN_SEED_PASSWORD:}}")
    private String adminSeedPassword;

    public AdminSeeder(AppUserRepository repository, AuthorizedNgoRepository authorizedNgoRepository, PasswordEncoder encoder, JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.authorizedNgoRepository = authorizedNgoRepository;
        this.encoder = encoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("ALTER TABLE fb_users MODIFY COLUMN profile_photo LONGTEXT");
        } catch (Exception ignored) {}
        try {
            jdbcTemplate.execute("ALTER TABLE fb_users MODIFY COLUMN address VARCHAR(1000)");
        } catch (Exception ignored) {}

        if (adminSeedEmail != null && !adminSeedEmail.isBlank() && adminSeedPassword != null && !adminSeedPassword.isBlank()) {
            String cleanEmail = adminSeedEmail.trim().toLowerCase();
            if (!repository.existsByEmailIgnoreCase(cleanEmail)) {
                AppUser admin = new AppUser();
                admin.setUsername("admin");
                admin.setFullName("FoodBridge Administrator");
                admin.setEmail(cleanEmail);
                admin.setPassword(encoder.encode(adminSeedPassword.trim()));
                admin.setRole(Role.ADMIN);
                admin.setStatus("ACTIVE");
                repository.save(admin);
            }
        }

        // Seed development test Authorized NGO records
        if (!authorizedNgoRepository.existsByRegistrationNumberIgnoreCase("NGO-10001")){
            authorizedNgoRepository.save(new AuthorizedNgo(
                "NGO-10001",
                "ABC Food Foundation",
                "John Kumar",
                "abc@example.org",
                "9876543210",
                "Chennai",
                "ACTIVE"
            ));
        }

        if (!authorizedNgoRepository.existsByRegistrationNumberIgnoreCase("NGO-10002")) {
            authorizedNgoRepository.save(new AuthorizedNgo(
                "NGO-10002",
                "Helping Hands Trust",
                "Priya Sharma",
                "helping@example.org",
                "9876543211",
                "Chennai",
                "ACTIVE"
            ));
        }

        if (!authorizedNgoRepository.existsByRegistrationNumberIgnoreCase("NGO-10003")) {
            authorizedNgoRepository.save(new AuthorizedNgo(
                "NGO-10003",
                "Aahar Care Society",
                "Vikram Singh",
                "aahar@example.org",
                "9876543212",
                "Chennai",
                "INACTIVE"
            ));
        }
        if (!authorizedNgoRepository.existsByRegistrationNumberIgnoreCase("NGO-10004")) {
            authorizedNgoRepository.save(new AuthorizedNgo(
                "NGO-100004",
                "Community Food Care",
                "Suthan SV",
                "sakthiprabu0706@gmail.com",
                "9842340839",
                "Coimbatore",
                "ACTIVE"
            ));
        }
    }
}
