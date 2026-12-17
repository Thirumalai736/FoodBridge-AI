package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "ngos")
public class Ngo {

    @Id
    private Long id;

    @Indexed(unique = true)
    private Long userId;
    private String ngoName;
    private String registrationNumber;
    private String contactPerson;
    private String phone;
    private String email;
    private String address;
    private String city;
    private Double capacityKg;
    private String verificationStatus;
    private String accountStatus; // ACTIVE, INACTIVE, SUSPENDED, PENDING, REJECTED
    private Boolean active;
    private Double latitude;
    private Double longitude;
    private java.util.List<String> acceptedFoodTypes;

    public Ngo() {
    }

    public Ngo(Long id, Long userId, String ngoName, String registrationNumber, String contactPerson, String phone, String email, String address, String city, Double capacityKg, String verificationStatus, Double latitude, Double longitude) {
        this.id = id;
        this.userId = userId;
        this.ngoName = ngoName;
        this.registrationNumber = registrationNumber;
        this.contactPerson = contactPerson;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.city = city;
        this.capacityKg = capacityKg;
        this.verificationStatus = verificationStatus;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getNgoName() {
        return ngoName;
    }

    public void setNgoName(String ngoName) {
        this.ngoName = ngoName;
    }

    public String getRegistrationNumber() {
        return registrationNumber;
    }

    public void setRegistrationNumber(String registrationNumber) {
        this.registrationNumber = registrationNumber;
    }

    public String getContactPerson() {
        return contactPerson;
    }

    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public Double getCapacityKg() {
        return capacityKg;
    }

    public void setCapacityKg(Double capacityKg) {
        this.capacityKg = capacityKg;
    }

    public String getVerificationStatus() {
        return verificationStatus;
    }

    public void setVerificationStatus(String verificationStatus) {
        this.verificationStatus = verificationStatus;
    }

    public String getAccountStatus() {
        return accountStatus;
    }

    public void setAccountStatus(String accountStatus) {
        this.accountStatus = accountStatus;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public java.util.List<String> getAcceptedFoodTypes() {
        return acceptedFoodTypes;
    }

    public void setAcceptedFoodTypes(java.util.List<String> acceptedFoodTypes) {
        this.acceptedFoodTypes = acceptedFoodTypes;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long userId;
        private String ngoName;
        private String registrationNumber;
        private String contactPerson;
        private String phone;
        private String email;
        private String address;
        private String city;
        private Double capacityKg;
        private String verificationStatus;
        private Double latitude;
        private Double longitude;
        private java.util.List<String> acceptedFoodTypes;

        public Builder acceptedFoodTypes(java.util.List<String> acceptedFoodTypes) {
            this.acceptedFoodTypes = acceptedFoodTypes;
            return this;
        }

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder userId(Long userId) {
            this.userId = userId;
            return this;
        }

        public Builder ngoName(String ngoName) {
            this.ngoName = ngoName;
            return this;
        }

        public Builder registrationNumber(String registrationNumber) {
            this.registrationNumber = registrationNumber;
            return this;
        }

        public Builder contactPerson(String contactPerson) {
            this.contactPerson = contactPerson;
            return this;
        }

        public Builder phone(String phone) {
            this.phone = phone;
            return this;
        }

        public Builder email(String email) {
            this.email = email;
            return this;
        }

        public Builder address(String address) {
            this.address = address;
            return this;
        }

        public Builder city(String city) {
            this.city = city;
            return this;
        }

        public Builder capacityKg(Double capacityKg) {
            this.capacityKg = capacityKg;
            return this;
        }

        public Builder verificationStatus(String verificationStatus) {
            this.verificationStatus = verificationStatus;
            return this;
        }

        public Builder accountStatus(String accountStatus) {
            this.accountStatus = accountStatus;
            return this;
        }

        public Builder active(Boolean active) {
            this.active = active;
            return this;
        }

        public Builder latitude(Double latitude) {
            this.latitude = latitude;
            return this;
        }

        public Builder longitude(Double longitude) {
            this.longitude = longitude;
            return this;
        }

        private String accountStatus;
        private Boolean active;

        public Ngo build() {
            Ngo n = new Ngo(id, userId, ngoName, registrationNumber, contactPerson, phone, email, address, city, capacityKg, verificationStatus, latitude, longitude);
            n.setAcceptedFoodTypes(this.acceptedFoodTypes);
            n.setAccountStatus(this.accountStatus);
            n.setActive(this.active);
            return n;
        }
    }
}
