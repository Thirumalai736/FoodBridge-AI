package com.foodbridge.core.dto;

public class AdminDTOs {

    public static class AnalyticsSummaryDTO {
        private Double totalSurplusRescuedKg;
        private Long totalMealsServed;
        private Double co2SavedKg;
        private Long activeDonors;
        private Long verifiedNgos;
        private Long activeVolunteers;
        private Integer averageFqiFreshnessScore;

        public AnalyticsSummaryDTO() {
        }

        public AnalyticsSummaryDTO(Double totalSurplusRescuedKg, Long totalMealsServed, Double co2SavedKg, Long activeDonors, Long verifiedNgos, Long activeVolunteers, Integer averageFqiFreshnessScore) {
            this.totalSurplusRescuedKg = totalSurplusRescuedKg;
            this.totalMealsServed = totalMealsServed;
            this.co2SavedKg = co2SavedKg;
            this.activeDonors = activeDonors;
            this.verifiedNgos = verifiedNgos;
            this.activeVolunteers = activeVolunteers;
            this.averageFqiFreshnessScore = averageFqiFreshnessScore;
        }

        public Double getTotalSurplusRescuedKg() {
            return totalSurplusRescuedKg;
        }

        public void setTotalSurplusRescuedKg(Double totalSurplusRescuedKg) {
            this.totalSurplusRescuedKg = totalSurplusRescuedKg;
        }

        public Long getTotalMealsServed() {
            return totalMealsServed;
        }

        public void setTotalMealsServed(Long totalMealsServed) {
            this.totalMealsServed = totalMealsServed;
        }

        public Double getCo2SavedKg() {
            return co2SavedKg;
        }

        public void setCo2SavedKg(Double co2SavedKg) {
            this.co2SavedKg = co2SavedKg;
        }

        public Long getActiveDonors() {
            return activeDonors;
        }

        public void setActiveDonors(Long activeDonors) {
            this.activeDonors = activeDonors;
        }

        public Long getVerifiedNgos() {
            return verifiedNgos;
        }

        public void setVerifiedNgos(Long verifiedNgos) {
            this.verifiedNgos = verifiedNgos;
        }

        public Long getActiveVolunteers() {
            return activeVolunteers;
        }

        public void setActiveVolunteers(Long activeVolunteers) {
            this.activeVolunteers = activeVolunteers;
        }

        public Integer getAverageFqiFreshnessScore() {
            return averageFqiFreshnessScore;
        }

        public void setAverageFqiFreshnessScore(Integer averageFqiFreshnessScore) {
            this.averageFqiFreshnessScore = averageFqiFreshnessScore;
        }

        public static Builder builder() {
            return new Builder();
        }

        public static class Builder {
            private Double totalSurplusRescuedKg;
            private Long totalMealsServed;
            private Double co2SavedKg;
            private Long activeDonors;
            private Long verifiedNgos;
            private Long activeVolunteers;
            private Integer averageFqiFreshnessScore;

            public Builder totalSurplusRescuedKg(Double totalSurplusRescuedKg) {
                this.totalSurplusRescuedKg = totalSurplusRescuedKg;
                return this;
            }

            public Builder totalMealsServed(Long totalMealsServed) {
                this.totalMealsServed = totalMealsServed;
                return this;
            }

            public Builder co2SavedKg(Double co2SavedKg) {
                this.co2SavedKg = co2SavedKg;
                return this;
            }

            public Builder activeDonors(Long activeDonors) {
                this.activeDonors = activeDonors;
                return this;
            }

            public Builder verifiedNgos(Long verifiedNgos) {
                this.verifiedNgos = verifiedNgos;
                return this;
            }

            public Builder activeVolunteers(Long activeVolunteers) {
                this.activeVolunteers = activeVolunteers;
                return this;
            }

            public Builder averageFqiFreshnessScore(Integer averageFqiFreshnessScore) {
                this.averageFqiFreshnessScore = averageFqiFreshnessScore;
                return this;
            }

            public AnalyticsSummaryDTO build() {
                return new AnalyticsSummaryDTO(totalSurplusRescuedKg, totalMealsServed, co2SavedKg, activeDonors, verifiedNgos, activeVolunteers, averageFqiFreshnessScore);
            }
        }
    }

    public static class UserProfileUpdateDTO {
        private String username;
        private String email;
        private String phone;
        private String status;

        public UserProfileUpdateDTO() {
        }

        public UserProfileUpdateDTO(String username, String email, String phone, String status) {
            this.username = username;
            this.email = email;
            this.phone = phone;
            this.status = status;
        }

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPhone() {
            return phone;
        }

        public void setPhone(String phone) {
            this.phone = phone;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }
}
