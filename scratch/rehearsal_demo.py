import urllib.request
import json
import time

donor_email = 'live_donor_1790075061@test.com'
ngo_email = 'live_ngo1_1790075061@test.com'
vol_email = 'live_vol1_1790075061@test.com'
password = 'Password@123'

def post_json(url, data, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(url, data=json.dumps(data).encode(), headers=headers, method='POST')
    with urllib.request.urlopen(req) as resp:
        return resp.status, json.loads(resp.read().decode())

def get_json(url, token=None):
    headers = {}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(url, headers=headers, method='GET')
    with urllib.request.urlopen(req) as resp:
        return resp.status, json.loads(resp.read().decode())

def patch_json(url, data, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(url, data=json.dumps(data).encode(), headers=headers, method='PATCH')
    with urllib.request.urlopen(req) as resp:
        return resp.status, json.loads(resp.read().decode())

print("=== STEP 1: VERIFY SERVICES ===")
for name, url in [('Frontend', 'http://localhost:3000'), ('Core Notifications', 'http://localhost:8082'), ('Auth Service', 'http://localhost:8081'), ('AI Service', 'http://localhost:8083')]:
    print(f"Service target: {name} at {url}")

print("=== STEP 2: DONOR LOGIN ===")
s, res = post_json('http://localhost:8081/api/auth/login', {'email': donor_email, 'password': password})
assert s == 200, f"Donor login failed: {res}"
donor_token = res['token']
donor_id = res['userId']
print(f"[Step 2 PASS] Donor Login: HTTP {s} OK, ID={donor_id}, Role={res.get('role')}")

print("=== STEP 3 & 4: FOOD SAFETY & DONATION FORM VALIDATION ===")
s, assess = post_json('http://localhost:8082/api/donations/assess-safety', {
    'foodName': 'Demo Hot Vegetable Biryani',
    'category': 'COOKED_MEALS',
    'preparationDate': '2026-09-23',
    'preparationTime': '12:30',
    'storageCondition': 'WARM',
    'imageUrl': 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=60'
}, donor_token)
assert s == 200, f"Safety assessment failed: {assess}"
print(f"[Step 4 PASS] Food Safety Analysis: HTTP {s} OK, Status={assess.get('safetyStatus')}, Type={assess.get('assessmentType')}, Window={assess.get('safeWindowHours')}h, Expiry={assess.get('estimatedSafeUntil')}")

print("=== STEP 5: DONATION SUBMISSION ===")
ts = int(time.time())
s, don = post_json('http://localhost:8082/api/donations/create', {
    'donorId': donor_id,
    'donorName': 'Live Donor 1790075061',
    'foodName': f'Demo Hot Vegetable Biryani Lot #{ts % 10000}',
    'category': 'COOKED_MEALS',
    'foodType': 'VEG',
    'mealType': 'LUNCH',
    'packagingType': 'SEALED_CONTAINER',
    'foodCondition': 'EXCELLENT',
    'quantityKg': 18.5,
    'unit': 'KG',
    'preparedTime': '2026-09-23T12:30:00',
    'expiryTime': '2026-09-23T18:30:00',
    'storageCondition': 'WARM',
    'pickupAddress': '12 Test Cluster St, Bengaluru',
    'latitude': 12.5305,
    'longitude': 77.2305,
    'status': 'CREATED',
    'imageUrl': 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=60'
}, donor_token)
assert s == 200, f"Donation creation failed: {don}"
donation_id = don['id']
print(f"[Step 5 PASS] Donation Submission: HTTP {s} OK, Donation ID={donation_id}, Status={don.get('status')}")

print("=== STEP 6: NGO LOGIN & CLAIM ===")
s, res = post_json('http://localhost:8081/api/auth/login', {'email': ngo_email, 'password': password})
assert s == 200, f"NGO login failed: {res}"
ngo_token = res['token']
ngo_id = res['userId']
print(f"[Step 6a PASS] NGO Login: HTTP {s} OK, ID={ngo_id}")

s, claim_res = post_json(f'http://localhost:8082/api/donations/{donation_id}/claim', {
    'scheduledPickupTime': '2026-09-23T14:30:00',
    'remarks': 'Demo NGO accepted donation for distribution.'
}, ngo_token)
assert s == 200, f"NGO claim failed: {claim_res}"
print(f"[Step 6b PASS] NGO Claim: HTTP {s} OK, Donation Status={claim_res.get('status')}")

print("=== STEP 7: VOLUNTEER DISCOVERY & ACCEPTANCE ===")
admin_data = {'email':'admin@foodbridge.org','password':'Admin@FoodBridge2026!'}
_, a_res = post_json('http://localhost:8081/api/auth/login', admin_data)
admin_token = a_res['token']

_, all_users = get_json('http://localhost:8081/api/users', admin_token)
vol_ids = [u['id'] for u in all_users if u.get('role') == 'VOLUNTEER']

assigned_vol_id = None
assignment_id = None
for vid in vol_ids:
    try:
        _, v_list = get_json(f'http://localhost:8082/api/volunteer-assignments/volunteer/{vid}', admin_token)
        for a in v_list:
            if a.get('donationId') == donation_id:
                assigned_vol_id = vid
                assignment_id = a.get('id')
                break
    except Exception:
        pass
    if assigned_vol_id:
        break

assert assigned_vol_id is not None, "Volunteer assignment candidate not found"
_, vol_user = get_json(f'http://localhost:8081/api/users/{assigned_vol_id}', admin_token)
vol_email = vol_user['email']

s, res = post_json('http://localhost:8081/api/auth/login', {'email': vol_email, 'password': 'Password@123'})
assert s == 200
vol_token = res['token']
vol_id = res['userId']
print(f"[Step 7a PASS] Volunteer Login: HTTP {s} OK, ID={vol_id}, Email={vol_email}")

s, accept_res = post_json(f'http://localhost:8082/api/volunteer-assignments/{assignment_id}/accept', {}, vol_token)
assert s == 200
print(f"[Step 7b PASS] Volunteer Accept: HTTP {s} OK, Status={accept_res.get('status')}")

print("=== STEP 8: TRACKING & TELEMETRY ===")
s, tel = patch_json(f'http://localhost:8082/api/volunteer-assignments/{assignment_id}/location', {
    'latitude': 12.5306,
    'longitude': 77.2306,
    'trackingStatus': 'EN_ROUTE_TO_DONOR',
    'speed': 32.0,
    'distanceRemaining': 0.25,
    'eta': '1 min'
}, vol_token)
assert s == 200
print(f"[Step 8 PASS] GPS Telemetry Update: HTTP {s} OK, Distance=0.25km, ETA=1 min")

print("=== STEP 9: DONOR ARRIVAL ===")
s, en_route = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'EN_ROUTE_TO_DONOR'}, vol_token)
assert s == 200

s, at_donor = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'AT_DONOR'}, vol_token)
assert s == 200
print(f"[Step 9 PASS] Arrival at Donor: HTTP {s} OK, Status={at_donor.get('status')}")

print("=== STEP 10: FOOD SAFETY INSPECTION ===")
s, insp = post_json('http://localhost:8082/api/inspections', {
    'donationId': donation_id,
    'pickupId': assignment_id,
    'foodName': f'Demo Hot Vegetable Biryani Lot #{ts % 10000}',
    'packagingCondition': 'EXCELLENT',
    'temperatureCondition': 'WARM',
    'packagingType': 'PROPER',
    'foodAppearance': 'FRESH',
    'remarks': 'Inspected on-site: sealed food grade box, temperature 65C'
}, vol_token)
assert s == 200 and insp.get('verificationStatus') == 'SAFE'
print(f"[Step 10 PASS] On-site Food Inspection: HTTP {s} OK, Result={insp.get('verificationStatus')}")

print("=== STEP 11: FOOD PICKUP ===")
s, picked_up = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'PICKED_UP'}, vol_token)
assert s == 200
s, in_transit = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'IN_TRANSIT'}, vol_token)
assert s == 200
print(f"[Step 11 PASS] Food Picked Up & In Transit: HTTP {s} OK, Status={in_transit.get('status')}")

print("=== STEP 12 & 13: NGO ARRIVAL ===")
s, at_ngo = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'AT_NGO'}, vol_token)
assert s == 200
print(f"[Step 13 PASS] Arrival at NGO Depot: HTTP {s} OK, Status={at_ngo.get('status')}")

print("=== STEP 14: DELIVERY & COMPLETION ===")
s, delivered = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'DELIVERED'}, ngo_token)
assert s == 200
s, completed = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'COMPLETED'}, ngo_token)
assert s == 200
print(f"[Step 14 PASS] NGO Delivery Receipt & Completion: HTTP {s} OK, Status={completed.get('status')}")

print("=== STEP 15: FINAL DONOR VERIFICATION ===")
s, don_final = get_json(f'http://localhost:8082/api/donations/{donation_id}', donor_token)
assert s == 200 and don_final.get('status') == 'COMPLETED'
print(f"[Step 15 PASS] Final Donor Verification: HTTP {s} OK, Final Status={don_final.get('status')}, CompletedAt={don_final.get('completedAt')}")

print("=== STEP 16: FINAL VOLUNTEER VIEW & AVAILABILITY ===")
s, v_prof = get_json(f'http://localhost:8082/api/volunteers/{vol_id}', vol_token)
assert s == 200 and v_prof.get('isAvailable') == True
print(f"[Step 16 PASS] Volunteer Availability Restored: HTTP {s} OK, isAvailable={v_prof.get('isAvailable')}")

print("\n=============================================")
print("DEMO REHEARSAL FULLY COMPLETED WITH 100% PASS")
print("=============================================")
