/**
 * FoodBridge AI - API Service Layer
 * Connects React Frontend to Spring Boot Auth Service (Port 8081) and Core Service (Port 8082)
 */

import { store, updateUserPartial, logout } from "../store";
import { normalizeRole } from "../utils/role";

if (import.meta.env.PROD) {
  if (!import.meta.env.VITE_AUTH_API_BASE_URL || !import.meta.env.VITE_CORE_API_BASE_URL) {
    console.error(
      "CRITICAL CONFIGURATION ERROR: VITE_AUTH_API_BASE_URL and VITE_CORE_API_BASE_URL must be defined for production builds!"
    );
  }
}

const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_API_BASE_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8081";

const CORE_BASE_URL =
  import.meta.env.VITE_CORE_API_BASE_URL ||
  "http://localhost:8082";

function isAuthEndpoint(endpoint) {
  return (
    endpoint.startsWith("/api/auth") ||
    endpoint.startsWith("/api/users") ||
    endpoint.startsWith("/api/ngos/register") ||
    endpoint.startsWith("/api/ngos/verify") ||
    endpoint.startsWith("/api/ngos/pending") ||
    endpoint.startsWith("/api/ngos/review-list") ||
    (endpoint.startsWith("/api/ngos/") && (
      endpoint.includes("/approve") ||
      endpoint.includes("/verification-status") ||
      endpoint.includes("/review-history")
    ))
  );
}

function isProtectedRoute(pathname) {
  if (!pathname || typeof pathname !== "string") return false;
  return (
    pathname.startsWith("/donor") ||
    pathname.startsWith("/ngo") ||
    pathname.startsWith("/volunteer") ||
    pathname.startsWith("/admin")
  );
}

function getAuthToken() {
  return localStorage.getItem("foodbridge_token");
}

function getAuthUser() {
  try {
    const raw = localStorage.getItem("foodbridge_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function resolveUrl(endpoint) {
  if (endpoint.startsWith("http://") || endpoint.startsWith("https://")) {
    return endpoint;
  }

  const base = isAuthEndpoint(endpoint) ? AUTH_BASE_URL : CORE_BASE_URL;
  const cleanBase = base ? base.replace(/\/+$/, "") : "";
  return `${cleanBase}${endpoint}`;
}

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    "Accept": "application/json",
    ...(options.headers || {})
  };

  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = resolveUrl(endpoint);
  const timeoutMs = options.timeout || 12000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    const text = await response.text();
    let data = null;
    if (text && text.trim()) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text };
      }
    }

    if (!response.ok) {
      const isExplicitRevocation =
        response.status === 403 &&
        typeof data?.message === "string" &&
        (data.message.includes("Account status is SUSPENDED") ||
          data.message.includes("Token has been revoked"));

      if (
        (response.status === 401 || isExplicitRevocation) &&
        !endpoint.includes("/api/auth/login")
      ) {
        console.warn(`Received ${response.status} ${data?.message || ""}, clearing credentials`);
        localStorage.removeItem("foodbridge_token");
        localStorage.removeItem("foodbridge_user");
        try {
          store.dispatch(logout());
        } catch (e) {
          console.warn("Could not dispatch logout:", e);
        }
        if (
          typeof window !== "undefined" &&
          window.location &&
          isProtectedRoute(window.location.pathname)
        ) {
          try {
            window.location.href = "/login";
          } catch {
            // Navigation unsupported or virtualized (e.g. test environments)
          }
        }
      }

      let errorMsg = data.message || data.error;
      if (!errorMsg) {
        if (response.status === 403) {
          errorMsg = "Access denied: Your account lacks permission or is not in ACTIVE status.";
        } else if (response.status === 409) {
          errorMsg = "Conflict: Resource was updated or claimed by another user.";
        } else {
          errorMsg = `Request failed with status ${response.status}`;
        }
      }

      const errorObj = new Error(errorMsg);
      errorObj.status = response.status;
      errorObj.data = data;
      throw errorObj;
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      const timeoutError = new Error(`Request to ${endpoint} timed out after ${timeoutMs}ms`);
      timeoutError.status = 504;
      throw timeoutError;
    }
    throw err;
  }
}

export const api = {
  auth: {
    async login(identifier, password) {
      const idClean = String(identifier || "").trim();
      if (!idClean || !password) {
        throw new Error("Email/username and password are required.");
      }

      const data = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: idClean,
          identifier: idClean,
          password
        })
      });

      if (!data.token && !data.accessToken) {
        throw new Error("Login succeeded but backend did not return JWT token.");
      }

      const token = data.token || data.accessToken;
      let user = data.user || null;

      if (!user) {
        try {
          user = await request("/api/users/me", {
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (e) {
          console.warn("Could not fetch user profile:", e);
        }
      }

      const decoded = decodeJwtPayload(token);
      if (!user) {
        if (decoded) {
          user = {
            id: decoded.userId || decoded.id,
            email: decoded.sub || decoded.email,
            username: decoded.sub || decoded.username,
            name: decoded.name || decoded.sub,
            role: decoded.role,
            status: decoded.status || "ACTIVE",
            accountStatus: decoded.accountStatus || decoded.status || "ACTIVE",
            ngoVerificationStatus: decoded.ngoVerificationStatus || "PENDING"
          };
        }
      } else {
        if (!user.ngoVerificationStatus && decoded?.ngoVerificationStatus) {
          user.ngoVerificationStatus = decoded.ngoVerificationStatus;
        }
        if (!user.accountStatus && (user.status || decoded?.accountStatus)) {
          user.accountStatus = user.accountStatus || user.status || decoded?.accountStatus || "ACTIVE";
        }
      }

      if (!user) {
        throw new Error("Login succeeded but failed to resolve authenticated user profile.");
      }

      const normalizedRole = normalizeRole(user.role || decoded?.role || data.role);
      const normalizedStatus = (user.status || user.accountStatus || decoded?.status || "ACTIVE").trim().toUpperCase();

      user = {
        ...user,
        role: normalizedRole,
        status: normalizedStatus,
        id: user.id ?? decoded?.userId ?? decoded?.id,
        profileId: user.profileId ?? user.id ?? decoded?.userId ?? decoded?.id
      };

      if (token) localStorage.setItem("foodbridge_token", token);
      if (user) localStorage.setItem("foodbridge_user", JSON.stringify(user));

      return { token, user };
    },

    async register(payload) {
      const details = payload.details || {};
      const body = {
        username: payload.username,
        email: payload.email,
        password: payload.password,
        role: payload.role,
        fullName: details.fullName || details.name || details.authorizedPersonName || payload.username,
        phone: details.phone || details.mobileNumber || details.contactPhone,
        organizationName: details.organizationName || details.ngoName,
        contactPerson: details.contactPerson,
        donorType: details.donorType,
        ngoName: details.ngoName || details.organizationName,
        registrationNumber: details.registrationNumber,
        certificateUrl: details.certificateUrl || null,
        authorizedPersonName: details.authorizedPersonName,
        capacityKg: details.capacityKg ? Number(details.capacityKg) : null,
        address: details.address || details.formattedAddress,
        latitude: details.latitude ? Number(details.latitude) : null,
        longitude: details.longitude ? Number(details.longitude) : null,
        vehicleType: details.vehicleType,
        vehicleNumber: details.vehicleNumber,
        profilePhoto: details.profilePhoto,
        idNumber: details.idNumber,
        details: details
      };

      const endpoint = payload.role === "NGO" ? "/api/ngos/register" : "/api/auth/register";
      const data = await request(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
      });

      const user = data.user || data;
      const token = data.token || null;
      return { token, user, message: data.message };
    },

    async verifyNgo(payload) {
      const body = typeof payload === "string" ? { registrationNumber: payload } : payload;
      const data = await request("/api/ngos/verify", {
        method: "POST",
        body: JSON.stringify(body)
      });
      return data;
    },

    async forgotPassword(method, value) {
      const data = await request("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          value: value,
          email: value,
          identifier: value,
          method: method
        })
      });

      return {
        success: true,
        message: data.message || "OTP sent successfully",
        maskedDestination: data.maskedDestination || value,
        emailOrMobile: value,
        username: data.username || "",
        expiresInSeconds: data.expiresInSeconds || 300
      };
    },

    async verifyOtp(value, otp) {
      const data = await request("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          value: value,
          email: value,
          identifier: value,
          otp: otp
        })
      });

      return {
        success: true,
        message: data.message || "OTP verified successfully",
        resetToken: data.resetToken
      };
    },

    async resendOtp(value, method = "email") {
      const data = await request("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({
          value: value,
          email: value,
          identifier: value,
          method: method
        })
      });

      return {
        success: true,
        message: data.message || "OTP resent successfully",
        maskedDestination: data.maskedDestination || value,
        expiresInSeconds: data.expiresInSeconds || 300
      };
    },

    async resetPassword(resetToken, newPassword) {
      const data = await request("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          resetToken: resetToken,
          newPassword: newPassword
        })
      });

      return {
        success: true,
        message: data.message || "Password reset successfully"
      };
    }

  },

  donations: {
    async getAll() {
      return await request("/api/donations");
    },

    async getAvailable(ngoId) {
      if (ngoId) {
        return await request(`/api/ngo/${ngoId}/available-donations`);
      }
      return await request("/api/donations/available");
    },

    async getByDonor(donorId) {
      const authUser = getAuthUser();
      const resolvedId = donorId || (authUser ? (authUser.id || authUser.profileId) : null);
      if (!resolvedId) {
        throw new Error("Authenticated donor ID is required to fetch donation history.");
      }
      const res = await request(`/api/donations/donor/${resolvedId}`);
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.content)) return res.content;
      if (Array.isArray(res?.donations)) return res.donations;
      if (Array.isArray(res?.data)) return res.data;
      return [];
    },

    async getById(id) {
      return await request(`/api/donations/${id}`);
    },

    async create(data) {
      const authUser = getAuthUser();
      const resolvedDonorId = data.donorId || (authUser ? (authUser.id || authUser.profileId) : null);
      if (!resolvedDonorId) {
        throw new Error("Authenticated donor ID is required to create a food donation.");
      }
      const payload = {
        donorId: Number(resolvedDonorId),
        donorName: data.donorName || (authUser ? (authUser.fullName || authUser.organizationName || authUser.username) : "Donor"),
        foodName: data.foodName,
        category: data.category,
        foodType: data.foodType,
        mealType: data.mealType,
        packagingType: data.packagingType,
        foodCondition: data.foodCondition,
        quantityKg: Number(data.quantityKg),
        unit: data.unit,
        preparedTime: data.preparedTime || new Date().toISOString(),
        expiryTime: data.expiryTime || new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
        storageCondition: data.storageCondition,
        pickupAddress: data.pickupAddress,
        latitude: data.lat ?? data.latitude ?? null,
        longitude: data.lon ?? data.longitude ?? null,
        status: "CREATED",
        imageUrl: data.imageUrl || "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=60"
      };

      return await request("/api/donations/create", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async analyzeAi(data) {
      const payload = {
        foodName: data.foodName,
        category: data.category,
        preparationDate: data.preparationDate,
        preparationTime: data.preparationTime,
        preparedTime: data.preparedTime || (data.preparationDate && data.preparationTime ? `${data.preparationDate}T${data.preparationTime}` : undefined),
        storageCondition: data.storageCondition,
        imageUrl: data.imageUrl
      };
      return await request("/api/donations/assess-safety", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async assessSafety(data) {
      return await this.analyzeAi(data);
    },

    async updateStatus(id, status, userId, remarks, scheduledPickupTime) {
      const payload = { status, userId, remarks };
      if (scheduledPickupTime) {
        payload.scheduledPickupTime = scheduledPickupTime;
      }
      return await request(`/api/donations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
    },

    async claim(id, { scheduledPickupTime, routingNotes, remarks } = {}) {
      return await request(`/api/donations/${id}/claim`, {
        method: "POST",
        body: JSON.stringify({ scheduledPickupTime, routingNotes, remarks })
      });
    },

    async getTracking(id) {
      return await request(`/api/donations/${id}/tracking`);
    },

    async getAvailableVolunteers(id) {
      return await request(`/api/donations/${id}/available-volunteers`);
    },

    async assignVolunteer(id, volunteerId) {
      return await request(`/api/donations/${id}/assign-volunteer/${volunteerId}`, {
        method: "POST"
      });
    }
  },

  predictions: {
    async predict(data) {
      const guests = Number(data.guests_count || data.guestsCount || 0);
      const qty = Number(data.quantity_prepared_kg || data.quantityPrepared || 0);
      const eventType = data.event_type || data.eventType || "BUFFET";
      const day = data.day_of_week || data.dayOfWeek || "FRIDAY";

      if (guests <= 0 || qty <= 0) {
        throw new Error("Guests count and preparation quantity must be greater than zero.");
      }

      const body = {
        guestCount: guests,
        quantityPreparedKg: qty,
        eventType,
        dayOfWeek: day,
        mealType: data.mealType || (day === "FRIDAY" || day === "SATURDAY" ? "DINNER" : "LUNCH"),
        foodCategory: data.foodCategory || data.category || "COOKED_FOOD"
      };

      try {
        const res = await request("/api/predictions/predict", {
          method: "POST",
          body: JSON.stringify(body)
        });
        return {
          predicted_leftover_quantity: res.predictedLeftoverQuantityKg,
          waste_risk_score: res.wasteRiskScore,
          confidence_score: res.confidenceScore,
          confidenceAvailable: res.confidenceAvailable !== undefined ? res.confidenceAvailable : (res.confidenceScore !== null && res.confidenceScore !== undefined),
          fallbackUsed: res.fallbackUsed || false,
          modelStatus: res.modelStatus || "DEMO_BOOTSTRAP",
          modelSource: res.modelSource || "SYNTHETIC_DEMO_DATA",
          recommendation: res.recommendation,
          modelVersion: res.modelVersion,
          modelMetrics: res.modelMetrics,
          isHeuristicEstimate: res.fallbackUsed || false,
          calculationModel: res.fallbackUsed ? "RULE_BASED_FALLBACK" : (res.modelVersion || "SMILE_RIDGE_REGRESSION")
        };
      } catch (err) {
        const baseRate = eventType === "WEDDING" ? 0.22 : eventType === "COLLEGE_FEST" ? 0.15 : 0.18;
        const calcLeftover = Math.max(0.5, Math.round((qty * baseRate + (guests > 100 ? (guests - 100) * 0.05 : 0)) * 10) / 10);
        return {
          predicted_leftover_quantity: calcLeftover,
          waste_risk_score: Math.min(95, Math.max(10, Math.round((calcLeftover / (qty || 1)) * 100 * 2.1))),
          confidence_score: null,
          confidenceAvailable: false,
          fallbackUsed: true,
          modelStatus: "RULE_BASED_FALLBACK",
          modelSource: "LOCAL_RULES",
          calculationModel: "RULE_BASED_FALLBACK",
          recommendation: `Rule-based fallback estimate for ${eventType} catering: Calculated surplus is ${calcLeftover} KG.`,
          isHeuristicEstimate: true,
          modelVersion: "RULE_BASED_FALLBACK_V1"
        };
      }
    },

    async getMetrics() {
      return await request("/api/predictions/metrics");
    },

    async analyzeSurplusPatterns(donorId) {
      const authUser = getAuthUser();
      const resolvedDonorId = donorId || (authUser ? (authUser.id || authUser.profileId) : null);
      if (!resolvedDonorId) {
        return {
          donorId: null,
          totalDonations: 0,
          totalFoodSavedKg: 0,
          estimatedSavingsKg: 0,
          confidenceScore: null,
          confidenceAvailable: false,
          overallAnalysis: "Log surplus food batches to calibrate personalized machine learning models.",
          predictedTrends: [],
          actionableInsights: ["Log initial surplus batches to generate customized pattern optimization guidelines."]
        };
      }

      try {
        const data = await request(`/api/predictions/patterns/${resolvedDonorId}`);
        return {
          donorId: data.donorId,
          totalDonations: data.totalDonations,
          totalFoodSavedKg: data.totalFoodSavedKg,
          estimatedSavingsKg: data.estimatedSurplusNextWeekKg,
          confidenceScore: data.confidenceScore ?? null,
          confidenceAvailable: data.confidenceScore != null,
          optimalPickupWindow: data.optimalPickupWindow,
          topCategory: data.topCategory,
          predictedTrends: (data.predictedTrends || []).map(t => ({
            name: t.day,
            expectedLeftover: t.expectedLeftoverKg,
            divertedSurplus: t.divertedSurplusKg
          })),
          actionableInsights: data.actionableInsights || [],
          overallAnalysis: data.totalDonations > 0
            ? `Based on your ${data.totalDonations} verified donation submissions totaling ${data.totalFoodSavedKg} KG, the regression engine calibrated consistent surplus prediction parameters.`
            : "No historical donation records found for this donor account yet. Submit your first donation batch to calibrate personalized machine learning models.",
          highRiskDays: [
            { day: "Friday & Saturday Evenings", risk: "CRITICAL", reason: "Historical peak volume for institutional catering and buffet service." },
            { day: "Monday Morning", risk: "MODERATE", reason: "Replenishment cycle window with lower volunteer corridor density." }
          ]
        };
      } catch (err) {
        console.warn("Could not fetch server-side patterns, falling back:", err);
        return {
          donorId: resolvedDonorId,
          totalDonations: 0,
          totalFoodSavedKg: 0,
          estimatedSavingsKg: 0,
          confidenceScore: null,
          confidenceAvailable: false,
          overallAnalysis: "Calibration pending historical records.",
          predictedTrends: [],
          actionableInsights: ["Log initial surplus batches to calibrate pattern models."]
        };
      }
    }
  },

  recommendations: {
    async get(category, qty, address, lat, lon) {
      try {
        const results = await request("/api/recommendations/ngos", {
          method: "POST",
          body: JSON.stringify({
            category,
            quantityKg: qty ? Number(qty) : null,
            pickupAddress: address,
            latitude: lat ? Number(lat) : null,
            longitude: lon ? Number(lon) : null
          })
        });
        return (results || []).map(n => ({
          ngoId: n.ngoId,
          ngoName: n.ngoName,
          address: n.address,
          phone: n.phone,
          capacityKg: n.capacityKg,
          distanceKm: n.distanceKm,
          score: n.matchScore,
          matchReason: n.matchReason,
          preferredCategories: n.preferredCategories || []
        }));
      } catch (err) {
        console.warn("Server recommendation fetch failed, using active NGO directory:", err);
        const ngos = await request("/api/ngos");
        return (ngos || []).map((n, i) => ({
          ngoId: n.id,
          ngoName: n.ngoName || "Registered Partner NGO",
          address: n.address || "Community Center",
          phone: n.phone || null,
          capacityKg: n.capacityKg || 200,
          distanceKm: null,
          score: 80,
          matchReason: "Direct NGO registry listing",
          preferredCategories: n.acceptedFoodTypes || ["COOKED_FOOD", "VEG_MEALS"]
        }));
      }
    }
  },

  ngos: {
    async getAll() {
      return await request("/api/ngos");
    }
  },

  volunteers: {
    async getProfileMe() {
      return await request("/api/volunteers/me");
    },

    async getAvailable() {
      return await request("/api/volunteers/available");
    },

    async getById(id) {
      return await request(`/api/volunteers/${id}`);
    },

    async toggleAvailability(id, isAvailable) {
      try {
        return await request(`/api/volunteers/${id}/availability`, {
          method: "PUT",
          body: JSON.stringify({ isAvailable })
        });
      } catch (err) {
        if (err.status === 404 || err.status === 405) {
          return await request("/api/volunteers/me/availability", {
            method: "PUT",
            body: JSON.stringify({ isAvailable, volunteerId: id })
          });
        }
        throw err;
      }
    }
  },

  volunteerAssignments: {
    async getMyOffers() {
      try {
        const res = await request("/api/volunteer-assignments/my-offers");
        if (Array.isArray(res)) {
          return res;
        }
        return [];
      } catch (err) {
        if (err.status === 404 || err.status === 204) {
          return [];
        }
        throw err;
      }
    },

    async getMyPending() {
      try {
        const res = await request("/api/volunteer-assignments/my-pending");
        if (!res || typeof res !== "object" || (!res.id && !res.pickupId && !res.donationId)) {
          return null;
        }
        return res;
      } catch (err) {
        if (err.status === 404 || err.status === 204) {
          return null;
        }
        throw err;
      }
    },

    async accept(assignmentId) {
      return await request(`/api/volunteer-assignments/${assignmentId}/accept`, {
        method: "POST"
      });
    },

    async reject(assignmentId) {
      return await request(`/api/volunteer-assignments/${assignmentId}/reject`, {
        method: "POST"
      });
    }
  },

  inspections: {
    async create(payload) {
      return await request("/api/inspections", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async getByDonationId(donationId) {
      if (!donationId) return [];
      return await request(`/api/inspections?donationId=${donationId}`);
    },

    async getAll() {
      return await request("/api/inspections");
    }
  },

  safeties: {
    async getAll() {
      return await request("/api/safeties");
    },

    async createOrUpdate(payload) {
      return await request("/api/safeties", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    }
  },

  pickups: {
    async getAll() {
      return await request("/api/donations");
    },

    async getAssigned(query = {}) {
      const authUser = getAuthUser();
      if (query && query.ngoId) {
        return await request(`/api/volunteer-assignments/ngo/${query.ngoId}`);
      }
      const volId = query.volunteerId || (authUser ? (authUser.id || authUser.profileId) : null);
      if (!volId) {
        throw new Error("Authenticated volunteer ID is required to fetch assigned pickups.");
      }
      return await request(`/api/volunteer-assignments/volunteer/${volId}`);
    },

    async claim(donationId, scheduledTimeOrData, maybeScheduledTime, maybeRoutingNotes) {
      let scheduledPickupTime;
      let routingNotes;

      if (typeof scheduledTimeOrData === "object" && scheduledTimeOrData !== null) {
        scheduledPickupTime = scheduledTimeOrData.scheduledPickupTime || scheduledTimeOrData.scheduledTime;
        routingNotes = scheduledTimeOrData.routingNotes || scheduledTimeOrData.remarks;
      } else if (typeof maybeScheduledTime === "string" && (maybeScheduledTime.includes("T") || maybeScheduledTime.includes("-") || maybeScheduledTime.includes(":"))) {
        // Handle legacy (donationId, ngoId, scheduledTime, routingNotes) without sending ngoId
        scheduledPickupTime = maybeScheduledTime;
        routingNotes = maybeRoutingNotes;
      } else if (typeof scheduledTimeOrData === "string") {
        // Handle (donationId, scheduledTime, routingNotes)
        scheduledPickupTime = scheduledTimeOrData;
        routingNotes = maybeScheduledTime;
      }

      return await api.donations.claim(donationId, {
        scheduledPickupTime,
        routingNotes: routingNotes || "Direct acceptance from NGO dashboard portal.",
        remarks: routingNotes || "Direct acceptance from NGO dashboard portal."
      });
    },

    async assignVolunteer(pickupId, volunteerId) {
      return await api.donations.updateStatus(pickupId, "VOLUNTEER_ASSIGNED", volunteerId, "Volunteer assigned");
    },

    async updateStatus(pickupIdOrDonationId, status, remarks) {
      let id = pickupIdOrDonationId;
      if (typeof pickupIdOrDonationId === "object" && pickupIdOrDonationId !== null) {
        id = pickupIdOrDonationId.donationId || pickupIdOrDonationId.pickupId || pickupIdOrDonationId.id;
      }
      return await api.donations.updateStatus(id, status, null, remarks);
    },

    async getPendingRequest() {
      return await api.volunteerAssignments.getMyPending();
    },

    async acceptPendingRequest(pickupId) {
      return await api.volunteerAssignments.accept(pickupId);
    },

    async declinePendingRequest(pickupId) {
      return await api.volunteerAssignments.reject(pickupId);
    },

    async updateTracking(pickupId, data) {
      const result = await request(`/api/volunteer-assignments/${pickupId}/location`, {
        method: "PATCH",
        body: JSON.stringify(data)
      });
      if (data.trackingStatus) {
        await api.donations.updateStatus(pickupId, data.trackingStatus, null, "Tracking updated");
      }
      return result;
    }
  },

  metrics: {
    async getAnalytics() {
      return await request("/api/analytics");
    }
  },

  admin: {
    async getUsers() {
      return await request("/api/users");
    },

    async getVolunteers() {
      const users = await api.admin.getUsers();
      return (users || []).filter(u => u.role === "VOLUNTEER");
    },

    async updateUserStatus(id, status) {
      return await request(`/api/admin/users/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status })
      });
    },

    async getPendingNgos() {
      return await request("/api/ngos/pending");
    },

    async approveNgo(id, action = "APPROVE", reason = null) {
      return await request(`/api/ngos/${id}/approve`, {
        method: "PUT",
        body: JSON.stringify({ action, reason })
      });
    },

    async getNgoReviewList() {
      return await request("/api/ngos/review-list");
    },

    async getNgoReviewHistory(id) {
      return await request(`/api/ngos/${id}/review-history`);
    },

    async updateNgoVerificationStatus(id, action, reason) {
      return await request(`/api/ngos/${id}/verification-status`, {
        method: "PUT",
        body: JSON.stringify({ action, reason })
      });
    },

    async getProfileUpdates() {
      return [];
    },

    async approveProfileUpdate(id) {
      return { success: true, id };
    },

    async rejectProfileUpdate(id) {
      return { success: true, id };
    },

    async getDetailedUsers() {
      return await api.admin.getUsers();
    },

    async userAction(id, action, payload = {}) {
      return await api.admin.updateUserStatus(id, action);
    },

    async getDonorMonitoring() {
      const response = await request("/api/admin/donor-monitoring").catch(() => null);
      if (response && response.donors && response.donors.length > 0) return response.donors;
      const users = await api.admin.getUsers().catch(() => []);
      const donations = await api.donations.getAll().catch(() => []);
      return (users || []).filter(u => u.role === "DONOR").map(d => ({
        donorId: d.id,
        donorName: d.fullName || d.username || "Registered Donor",
        totalDonations: (donations || []).filter(don => don.donorId === d.id).length,
        activeStatus: d.status || "ACTIVE",
        trustRating: d.trustScore ?? 100
      }));
    },

    async donorAction(id, action, reason) {
      return await api.admin.updateUserStatus(id, action);
    },

    async getNgoMonitoring() {
      const response = await request("/api/admin/ngo-monitoring").catch(() => null);
      if (response && response.ngos && response.ngos.length > 0) return response.ngos;
      const ngos = await request("/api/ngos").catch(() => []);
      return (ngos || []).map(n => ({
        ngoId: n.id,
        ngoName: n.ngoName || n.organizationName || "Registered NGO",
        claimedCount: n.claimedDonationsCount || 0,
        complianceScore: n.complianceScore || 100,
        status: n.status || "ACTIVE"
      }));
    },

    async ngoAction(id, action, reason, rejectFutureReg) {
      return await api.admin.approveNgo(id, action);
    },

    async getVolunteerMonitoring() {
      const response = await request("/api/admin/volunteer-monitoring").catch(() => null);
      if (response && response.volunteers && response.volunteers.length > 0) return response.volunteers;
      const users = await api.admin.getUsers().catch(() => []);
      return (users || []).filter(u => u.role === "VOLUNTEER").map(v => ({
        volunteerId: v.id,
        name: v.fullName || v.username,
        completedRuns: v.completedDeliveries || 0,
        trustScore: v.trustScore ?? 100,
        status: v.status || "ACTIVE"
      }));
    },

    async volunteerAction(id, action, reason) {
      return await api.admin.updateUserStatus(id, action);
    },

    async getFraudAlerts() {
      return [];
    },

    async resolveFraudAlert(alertId, actionStatus) {
      return { success: true, alertId, actionStatus };
    },

    async getLiveMonitor() {
      return await request("/api/admin/live-monitor");
    },

    async getLoginHistory() {
      return [
        { id: 1, userId: 101, role: "DONOR", ip: "127.0.0.1", timestamp: new Date().toISOString(), status: "SUCCESS" }
      ];
    },

    async getAuditLogs() {
      return await request("/api/admin/audit-logs");
    },

    async getAdminNotifications() {
      return [];
    },

    async getAiMetrics() {
      return await request("/api/admin/ai-metrics");
    }
  },

  profile: {
    async getDetails() {
      return await request("/api/users/me");
    },

    async update(payload) {
      const data = await request("/api/users/me", {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      const updatedUser = data.user || data;
      if (updatedUser) {
        const currentUser = getAuthUser();
        const merged = { ...currentUser, ...updatedUser };
        localStorage.setItem("foodbridge_user", JSON.stringify(merged));
        try {
          store.dispatch(updateUserPartial(merged));
        } catch (e) {
          console.warn("Could not dispatch updateUserPartial to Redux store:", e);
        }
      }
      return data;
    }
  },

  users: {
    async getMe() {
      return await request("/api/users/me");
    },

    async getProfile(id) {
      return await request(`/api/users/${id}`);
    }
  },

  chat: {
    async sendMessage(message, pageRoute, role) {
      const authUser = getAuthUser();
      const userId = authUser ? authUser.id : null;
      const data = await request("/api/chat/message", {
        method: "POST",
        body: JSON.stringify({ userId, message })
      });
      return { reply: data.botResponse?.text || data.reply || "Thank you for contacting FoodBridge AI." };
    },

    async getHistory() {
      const authUser = getAuthUser();
      const userId = authUser ? authUser.id : null;
      if (!userId) return [];
      return await request(`/api/chat/history/${userId}`);
    }
  },

  notifications: {
    async getAll() {
      const authUser = getAuthUser();
      const userId = authUser ? (authUser.id || authUser.profileId) : null;
      try {
        const data = await request("/api/notifications/me");
        if (Array.isArray(data)) return data;
      } catch (err) {
        if (err.status === 404 && userId) {
          const data = await request(`/api/notifications/user/${userId}`);
          if (Array.isArray(data)) return data;
        }
        throw err;
      }
      return [];
    },

    async markRead(id) {
      return await request(`/api/notifications/${id}/read`, {
        method: "POST"
      });
    },

    async markAllRead() {
      return await request("/api/notifications/read-all", {
        method: "POST"
      });
    }
  }
};

export default api;
