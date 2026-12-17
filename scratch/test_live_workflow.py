import sys
import time
import json
import urllib.request
import urllib.error

AUTH_URL = "http://localhost:8081"
CORE_URL = "http://localhost:8082"
AI_URL = "http://localhost:8083"

def http_req(url, method="GET", data=None, headers=None):
    if headers is None:
        headers = {}
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            content = resp.read().decode("utf-8")
            if not content:
                return resp.status, None
            try:
                return resp.status, json.loads(content)
            except Exception:
                return resp.status, content
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        try:
            return e.code, json.loads(content)
        except Exception:
            return e.code, content
    except Exception as e:
        return 500, str(e)

def run():
    ts = int(time.time())
    print(f"=== Starting E2E Live Workflow Test [{ts}] ===")

    # 1. Health checks
    for name, base_url in [("Auth", AUTH_URL), ("Core", CORE_URL), ("AI", AI_URL)]:
        status, res = http_req(f"{base_url}/actuator/health")
        print(f"[{name} Health Check] Status: {status}")

    # 2. Login as Admin
    status, admin_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={
        "email": "admin@foodbridge.org",
        "password": "Admin@FoodBridge2026!"
    })
    if status != 200 or "token" not in admin_auth:
        # Try alternate seed password
        status, admin_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={
            "email": "admin@foodbridge.org",
            "password": "Admin@123"
        })
    print(f"[Admin Login] Status: {status}, User ID: {admin_auth.get('user', {}).get('id') if isinstance(admin_auth, dict) else None}")
    admin_token = admin_auth.get("token") if isinstance(admin_auth, dict) else None
    if not admin_token:
        print("ERROR: Admin login failed. Cannot approve NGOs.")
        sys.exit(1)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Coordinate setup for isolated run cluster
    base_lat = round(12.5000 + ((ts % 1000) * 0.0005), 6)
    base_lng = round(77.2000 + ((ts % 1000) * 0.0005), 6)
    donor_lat, donor_lng = base_lat, base_lng
    ngo1_lat, ngo1_lng = round(base_lat + 0.0001, 6), round(base_lng + 0.0001, 6) # 15 meters away
    ngo2_lat, ngo2_lng = round(base_lat + 0.15, 6), round(base_lng + 0.15, 6) # ~20 km away
    vol1_lat, vol1_lng = round(base_lat + 0.0002, 6), round(base_lng + 0.0002, 6) # 30 meters away
    vol2_lat, vol2_lng = round(base_lat + 0.12, 6), round(base_lng + 0.12, 6) # ~16 km away

    # 3. Register & Login Donor
    donor_email = f"live_donor_{ts}@test.com"
    status, donor_reg = http_req(f"{AUTH_URL}/api/auth/register", method="POST", data={
        "username": f"donor_{ts}",
        "fullName": f"Live Donor {ts}",
        "email": donor_email,
        "password": "Password@123",
        "role": "DONOR",
        "phone": f"9876{ts % 1000000:06d}",
        "address": "12 Test Cluster St, Bengaluru",
        "latitude": donor_lat,
        "longitude": donor_lng
    })
    print(f"[Register Donor] Status: {status}")
    status, donor_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={
        "email": donor_email,
        "password": "Password@123"
    })
    donor_token = donor_auth.get("token") if isinstance(donor_auth, dict) else None
    donor_id = donor_auth.get("user", {}).get("id") if isinstance(donor_auth, dict) else None
    donor_headers = {"Authorization": f"Bearer {donor_token}"}
    print(f"[Login Donor] Status: {status}, Token present: {bool(donor_token)}, ID: {donor_id}")

    # 4. Register & Login NGO 1 (Closer to Donor: ~15 meters away)
    ngo1_email = f"live_ngo1_{ts}@test.com"
    status, ngo1_reg = http_req(f"{AUTH_URL}/api/auth/register", method="POST", data={
        "username": f"ngo1_{ts}",
        "fullName": f"Hope Shelter Near {ts}",
        "email": ngo1_email,
        "password": "Password@123",
        "role": "NGO",
        "phone": f"9875{ts % 1000000:06d}",
        "address": "45 Test Cluster St, Bengaluru",
        "latitude": ngo1_lat,
        "longitude": ngo1_lng,
        "ngoName": f"Hope Shelter Near {ts}",
        "registrationNumber": f"NGO-REG-NEAR-{ts}",
        "darpanId": f"DARPAN-{ts}",
        "verificationStatus": "VERIFIED"
    })
    print(f"[Register NGO 1 Near] Status: {status}")
    ngo1_user_id = ngo1_reg.get("user", {}).get("id") if isinstance(ngo1_reg, dict) else None

    # 5. Register & Login NGO 2 (Farther from Donor: ~20 km away)
    ngo2_email = f"live_ngo2_{ts}@test.com"
    status, ngo2_reg = http_req(f"{AUTH_URL}/api/auth/register", method="POST", data={
        "username": f"ngo2_{ts}",
        "fullName": f"Shelter Far {ts}",
        "email": ngo2_email,
        "password": "Password@123",
        "role": "NGO",
        "phone": f"9874{ts % 1000000:06d}",
        "address": "100 Far Cluster Ave, Bengaluru",
        "latitude": ngo2_lat,
        "longitude": ngo2_lng,
        "ngoName": f"Shelter Far {ts}",
        "registrationNumber": f"NGO-REG-FAR-{ts}",
        "darpanId": f"DARPAN-FAR-{ts}",
        "verificationStatus": "VERIFIED"
    })
    print(f"[Register NGO 2 Far] Status: {status}")
    ngo2_user_id = ngo2_reg.get("user", {}).get("id") if isinstance(ngo2_reg, dict) else None

    # Admin verifies both NGOs to ensure active status
    s1, r1 = http_req(f"{AUTH_URL}/api/ngos/{ngo1_user_id}/verification-status", method="PUT", data={"action": "VERIFY"}, headers=admin_headers)
    s2, r2 = http_req(f"{AUTH_URL}/api/ngos/{ngo2_user_id}/verification-status", method="PUT", data={"action": "VERIFY"}, headers=admin_headers)
    assert s1 == 200, f"NGO 1 verification failed: {r1}"
    assert s2 == 200, f"NGO 2 verification failed: {r2}"
    print(f"[Admin Verification] NGOs {ngo1_user_id} and {ngo2_user_id} verified")

    # Login both NGOs
    status, ngo1_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={"email": ngo1_email, "password": "Password@123"})
    ngo1_token = ngo1_auth.get("token") if isinstance(ngo1_auth, dict) else None
    ngo1_headers = {"Authorization": f"Bearer {ngo1_token}"}
    print(f"[Login NGO 1] Status: {status}, Token present: {bool(ngo1_token)}")

    status, ngo2_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={"email": ngo2_email, "password": "Password@123"})
    ngo2_token = ngo2_auth.get("token") if isinstance(ngo2_auth, dict) else None
    ngo2_headers = {"Authorization": f"Bearer {ngo2_token}"}
    print(f"[Login NGO 2] Status: {status}, Token present: {bool(ngo2_token)}")

    # 6. Register & Login Volunteer 1 (Near: ~30 meters away)
    vol1_email = f"live_vol1_{ts}@test.com"
    status, vol1_reg = http_req(f"{AUTH_URL}/api/auth/register", method="POST", data={
        "username": f"vol1_{ts}",
        "fullName": f"Volunteer Near {ts}",
        "email": vol1_email,
        "password": "Password@123",
        "role": "VOLUNTEER",
        "phone": f"9873{ts % 1000000:06d}",
        "vehicleType": "TWO_WHEELER",
        "vehicleNumber": f"KA-01-EA-{ts % 10000:04d}",
        "latitude": vol1_lat,
        "longitude": vol1_lng
    })
    print(f"[Register Vol 1 Near] Status: {status}")
    status, vol1_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={"email": vol1_email, "password": "Password@123"})
    vol1_token = vol1_auth.get("token") if isinstance(vol1_auth, dict) else None
    vol1_user_id = vol1_auth.get("user", {}).get("id") if isinstance(vol1_auth, dict) else None
    vol1_headers = {"Authorization": f"Bearer {vol1_token}"}
    print(f"[Login Vol 1] Status: {status}, Token present: {bool(vol1_token)}")

    # 7. Register & Login Volunteer 2 (Farther: ~16 km away)
    vol2_email = f"live_vol2_{ts}@test.com"
    status, vol2_reg = http_req(f"{AUTH_URL}/api/auth/register", method="POST", data={
        "username": f"vol2_{ts}",
        "fullName": f"Volunteer Far {ts}",
        "email": vol2_email,
        "password": "Password@123",
        "role": "VOLUNTEER",
        "phone": f"9872{ts % 1000000:06d}",
        "vehicleType": "TWO_WHEELER",
        "vehicleNumber": f"KA-01-EB-{ts % 10000:04d}",
        "latitude": vol2_lat,
        "longitude": vol2_lng
    })
    print(f"[Register Vol 2 Far] Status: {status}")
    status, vol2_auth = http_req(f"{AUTH_URL}/api/auth/login", method="POST", data={"email": vol2_email, "password": "Password@123"})
    vol2_token = vol2_auth.get("token") if isinstance(vol2_auth, dict) else None
    vol2_user_id = vol2_auth.get("user", {}).get("id") if isinstance(vol2_auth, dict) else None
    vol2_headers = {"Authorization": f"Bearer {vol2_token}"}
    print(f"[Login Vol 2] Status: {status}, Token present: {bool(vol2_token)}")

    # Mark both volunteers online/available
    http_req(f"{CORE_URL}/api/volunteers/availability", method="PUT", data={"isAvailable": True}, headers=vol1_headers)
    http_req(f"{CORE_URL}/api/volunteers/availability", method="PUT", data={"isAvailable": True}, headers=vol2_headers)
    print(f"[Volunteer Availability] Both volunteers set to AVAILABLE")

    # 8. Donor Creates a Food Donation with future pickup time (2 hours from now)
    future_time = time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(time.time() + 7200))
    status, donation = http_req(f"{CORE_URL}/api/donations", method="POST", data={
        "foodName": f"Fresh Vegetable Biryani Lot #{ts}",
        "category": "COOKED_MEALS",
        "foodType": "COOKED_FOOD",
        "mealType": "LUNCH",
        "quantityKg": 25.0,
        "unit": "kg",
        "pickupAddress": "12 Test Cluster St, Bengaluru",
        "latitude": donor_lat,
        "longitude": donor_lng,
        "preparedTime": time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(time.time() - 3600)),
        "expiryHours": 6,
        "scheduledPickupTime": future_time,
        "foodCondition": "FRESH",
        "packagingType": "SEALED_CONTAINER",
        "storageCondition": "WARM",
        "tempCelsius": 65.0,
        "phLevel": 6.2,
        "odorGrade": 5,
        "visualAppearanceGrade": 5,
        "safetyStatus": "SAFE",
        "assessmentStatus": "ASSESSED",
        "assessmentType": "RULE_BASED",
        "confidenceScore": 95.0,
        "safeWindowHours": 5.0,
        "recommendation": "Safe for consumption within 5 hours"
    }, headers=donor_headers)
    print(f"[Donor Create Donation] Status: {status}, Response: {donation if status != 200 else 'Created ID ' + str(donation.get('id'))}")
    if status != 201 and status != 200:
        print(f"ERROR: Donation creation failed: {donation}")
        sys.exit(1)
    donation_id = donation["id"]
    print(f"Created Donation ID: {donation_id}, Status: {donation.get('status')}")

    # 9. Verify Nearest NGO Offer Routing
    # NGO 1 (Closer) should see the donation under /api/donations/available
    status, avail_ngo1 = http_req(f"{CORE_URL}/api/donations/available", headers=ngo1_headers)
    ngo1_ids = [d.get("id") for d in (avail_ngo1 if isinstance(avail_ngo1, list) else [])]
    print(f"[NGO 1 Available Offers] Found {len(ngo1_ids)} donations, includes {donation_id}: {donation_id in ngo1_ids}")

    # NGO 2 (Farther) should NOT see the donation under /api/donations/available (routed to NGO 1 first)
    status, avail_ngo2 = http_req(f"{CORE_URL}/api/donations/available", headers=ngo2_headers)
    ngo2_ids = [d.get("id") for d in (avail_ngo2 if isinstance(avail_ngo2, list) else [])]
    print(f"[NGO 2 Available Offers] Found {len(ngo2_ids)} donations, includes {donation_id}: {donation_id in ngo2_ids}")

    assert donation_id in ngo1_ids, "NGO 1 (nearest) must receive the active offer!"
    assert donation_id not in ngo2_ids, "NGO 2 (farther) must NOT receive the offer while NGO 1 has it!"
    print("[OK] Nearest-NGO Offer Routing Verified!")

    # 10. NGO 1 Accepts the Donation
    status, claim_res = http_req(f"{CORE_URL}/api/donations/{donation_id}/claim", method="POST", data={
        "scheduledPickupTime": future_time
    }, headers=ngo1_headers)
    print(f"[NGO 1 Claim Donation] Status: {status}, Status: {claim_res.get('status') if isinstance(claim_res, dict) else claim_res}")
    assert status == 200, f"Claim failed: {claim_res}"

    # 11. Volunteer Assignment Verification
    # Near volunteer (Vol 1) should receive the assignment offer
    time.sleep(1)
    status, vol1_offers = http_req(f"{CORE_URL}/api/volunteer-assignments/my-offers", headers=vol1_headers)
    vol1_offer_ids = [o.get("donationId") for o in (vol1_offers if isinstance(vol1_offers, list) else [])]
    print(f"[Vol 1 Offers] Count: {len(vol1_offers) if isinstance(vol1_offers, list) else 0}, Has donation: {str(donation_id) in [str(x) for x in vol1_offer_ids]}")

    status, vol2_offers = http_req(f"{CORE_URL}/api/volunteer-assignments/my-offers", headers=vol2_headers)
    vol2_offer_ids = [o.get("donationId") for o in (vol2_offers if isinstance(vol2_offers, list) else [])]
    print(f"[Vol 2 Offers] Count: {len(vol2_offers) if isinstance(vol2_offers, list) else 0}, Has donation: {str(donation_id) in [str(x) for x in vol2_offer_ids]}")

    # Check pending assignment for Vol 1
    status, pending_vol1 = http_req(f"{CORE_URL}/api/volunteer-assignments/my-pending", headers=vol1_headers)
    print(f"[Vol 1 Pending Assignment] Status: {status}, Assignment ID: {pending_vol1.get('id') if isinstance(pending_vol1, dict) else None}")
    assignment_id = pending_vol1.get("id") if isinstance(pending_vol1, dict) else None
    assert assignment_id is not None, f"Expected pending assignment for Vol 1: {pending_vol1}"

    # 12. Authorization Check: Vol 2 attempts to accept Vol 1's assignment (Must fail 403 Forbidden)
    status, bad_accept = http_req(f"{CORE_URL}/api/volunteer-assignments/{assignment_id}/accept", method="POST", headers=vol2_headers)
    print(f"[Security Check: Vol 2 Accept Vol 1 Assignment] Status: {status} (Expected 403 Forbidden)")
    assert status == 403, f"Expected 403 Forbidden but got {status}"
    print("[OK] Volunteer Assignment Ownership Security Guard Verified!")

    # 13. Vol 1 Accepts the Assignment
    status, accept_res = http_req(f"{CORE_URL}/api/volunteer-assignments/{assignment_id}/accept", method="POST", headers=vol1_headers)
    print(f"[Vol 1 Accept Assignment] Status: {status}, Assignment Status: {accept_res.get('status') if isinstance(accept_res, dict) else accept_res}")
    assert status == 200, f"Accept failed: {accept_res}"

    # Verify donation status is VOLUNTEER_ACCEPTED
    status, don_chk = http_req(f"{CORE_URL}/api/donations/{donation_id}", headers=donor_headers)
    print(f"[Donation Status Check] Status: {don_chk.get('status')}")
    assert don_chk.get("status") == "VOLUNTEER_ACCEPTED"

    # 14. Volunteer transitions: EN_ROUTE_TO_DONOR
    status, st1 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "EN_ROUTE_TO_DONOR",
        "notes": "Volunteer courier en route to donor collection point"
    }, headers=vol1_headers)
    print(f"[Status Transition -> EN_ROUTE_TO_DONOR] Status: {status}")
    assert status == 200

    # 15. Volunteer updates live GPS telemetry
    status, tel1 = http_req(f"{CORE_URL}/api/volunteer-assignments/{assignment_id}/location", method="PATCH", data={
        "latitude": round(base_lat + 0.00015, 6),
        "longitude": round(base_lng + 0.00015, 6),
        "trackingStatus": "EN_ROUTE_TO_DONOR",
        "speed": 28.5,
        "distanceRemaining": 0.45,
        "eta": "2 mins"
    }, headers=vol1_headers)
    print(f"[Live Telemetry Update] Status: {status}")
    assert status == 200

    # 16. Volunteer transitions: AT_DONOR
    status, st2 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "AT_DONOR",
        "notes": "Arrived within geofence at donor facility"
    }, headers=vol1_headers)
    print(f"[Status Transition -> AT_DONOR] Status: {status}")
    assert status == 200

    # 17. Volunteer Submits On-Site Food Safety Inspection (PASSED)
    status, insp_res = http_req(f"{CORE_URL}/api/inspections", method="POST", data={
        "donationId": donation_id,
        "pickupId": assignment_id,
        "packagingCondition": "EXCELLENT",
        "temperatureCondition": "WARM",
        "packagingType": "PROPER",
        "foodAppearance": "FRESH",
        "remarks": "Packaging sealed, hot temperature confirmed at 64C, visual inspection passed"
    }, headers=vol1_headers)
    print(f"[Food Safety Inspection Submission] Status: {status}, Verification: {insp_res.get('verificationStatus') if isinstance(insp_res, dict) else insp_res}")
    assert status == 200
    assert insp_res.get("verificationStatus") == "SAFE"
    print("[OK] Food Safety Inspection Passed (SAFE)!")

    # 18. Volunteer Confirms Handover: PICKED_UP
    status, st3 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "PICKED_UP",
        "notes": "Food inspected, accepted, and loaded into insulated carrier"
    }, headers=vol1_headers)
    print(f"[Status Transition -> PICKED_UP] Status: {status}")
    assert status == 200

    # 19. Transit to NGO: IN_TRANSIT
    status, st4 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "IN_TRANSIT",
        "notes": "Courier en route to recipient NGO shelter"
    }, headers=vol1_headers)
    print(f"[Status Transition -> IN_TRANSIT] Status: {status}")
    assert status == 200

    # 20. Arrive at NGO: AT_NGO
    status, st5 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "AT_NGO",
        "notes": "Arrived at recipient NGO shelter receiving bay"
    }, headers=vol1_headers)
    print(f"[Status Transition -> AT_NGO] Status: {status}")
    assert status == 200

    # 21. NGO logs delivery receipt: DELIVERED
    status, st6 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "DELIVERED",
        "notes": "Insulated food carrier handed over and verified by NGO receiving staff"
    }, headers=ngo1_headers)
    print(f"[Status Transition -> DELIVERED] Status: {status}")
    assert status == 200

    # 22. NGO confirms delivery receipt: COMPLETED
    status, st7 = http_req(f"{CORE_URL}/api/donations/{donation_id}/status", method="PATCH", data={
        "status": "COMPLETED",
        "notes": "Receipt verified by NGO receiving manager. Mission complete."
    }, headers=ngo1_headers)
    print(f"[Status Transition -> COMPLETED] Status: {status}")
    assert status == 200

    # 23. Final Verification of Completed Donation
    status, final_don = http_req(f"{CORE_URL}/api/donations/{donation_id}", headers=donor_headers)
    print(f"[Final Donation State] Status: {final_don.get('status')}, CompletedAt: {final_don.get('completedAt')}")
    assert final_don.get("status") == "COMPLETED"

    print("\n============================================================")
    print("SUCCESS: Full E2E Lifecycle Verified from CREATED to COMPLETED!")
    print(f"Lifecycle Steps: CREATED -> NGO_OFFERED -> NGO_ACCEPTED -> VOLUNTEER_ASSIGNED -> VOLUNTEER_ACCEPTED -> EN_ROUTE_TO_DONOR -> AT_DONOR -> INSPECTION(SAFE) -> PICKED_UP -> IN_TRANSIT -> AT_NGO -> DELIVERED -> COMPLETED")
    print("============================================================\n")

if __name__ == "__main__":
    run()
