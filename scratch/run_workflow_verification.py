import sys
import json
import time
import urllib.request
import urllib.error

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

print('--- Phase 1: Donor Login ---')
s, res = post_json('http://localhost:8081/api/auth/login', {'email': donor_email, 'password': password})
assert s == 200
donor_token = res['token']
donor_id = res['userId']
print(f'Donor Login: {s} OK, ID={donor_id}')

print('--- Phase 2 & 3: Assess Safety ---')
s, assess_res = post_json('http://localhost:8082/api/donations/assess-safety', {
    'foodName': 'Surplus Vegetable Pilaf and Dal',
    'category': 'COOKED_MEALS',
    'preparationDate': '2026-09-23',
    'preparationTime': '12:00',
    'storageCondition': 'WARM',
    'imageUrl': 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc'
}, donor_token)
print(f"Safety Assessment: {s} OK, safetyStatus={assess_res.get('safetyStatus')}, assessmentType={assess_res.get('assessmentType')}, modelAvailable={assess_res.get('modelAvailable')}")

print('--- Phase 4: Submit Donation ---')
s, don_res = post_json('http://localhost:8082/api/donations/create', {
    'donorId': donor_id,
    'donorName': 'Live Donor 1790075061',
    'foodName': 'Surplus Vegetable Pilaf and Dal Batch 2',
    'category': 'COOKED_MEALS',
    'foodType': 'VEG',
    'mealType': 'LUNCH',
    'packagingType': 'SEALED_CONTAINER',
    'foodCondition': 'EXCELLENT',
    'quantityKg': 20.0,
    'unit': 'KG',
    'preparedTime': '2026-09-23T11:00:00',
    'expiryTime': '2026-09-23T18:00:00',
    'storageCondition': 'WARM',
    'pickupAddress': '12 Test Cluster St, Bengaluru',
    'latitude': 12.5305,
    'longitude': 77.2305,
    'status': 'CREATED',
    'imageUrl': 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc'
}, donor_token)
donation_id = don_res.get('id')
print(f"Create Donation: {s} OK, Donation ID={donation_id}, Status={don_res.get('status')}")

print('--- Phase 5 & 6: NGO Login & Claim ---')
s, res = post_json('http://localhost:8081/api/auth/login', {'email': ngo_email, 'password': password})
assert s == 200
ngo_token = res['token']
ngo_id = res['userId']
print(f'NGO Login: {s} OK, ID={ngo_id}')

# Claim donation
s, claim_res = post_json(f'http://localhost:8082/api/donations/{donation_id}/claim', {
    'scheduledPickupTime': '2026-09-23T14:00:00',
    'remarks': 'Accepted by nearest NGO depot'
}, ngo_token)
print(f"NGO Claim Donation: {s} OK, Status={claim_res.get('status')}")

print('--- Phase 7: Volunteer Login & Accept ---')
# Check which volunteer received the assignment for this donation
admin_data = {'email':'admin@foodbridge.org','password':'Admin@FoodBridge2026!'}
_, a_res = post_json('http://localhost:8081/api/auth/login', admin_data)
admin_token = a_res['token']

assigned_vol_id = None
assignment_id = None

_, all_users = get_json('http://localhost:8081/api/users', admin_token)
vol_ids = [u['id'] for u in all_users if u.get('role') == 'VOLUNTEER']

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

print(f"Assigned Volunteer ID: {assigned_vol_id}, Assignment ID: {assignment_id}")
assert assigned_vol_id is not None
assert assignment_id is not None

# Fetch assigned volunteer user info to login
_, vol_user = get_json(f'http://localhost:8081/api/users/{assigned_vol_id}', admin_token)
assigned_vol_email = vol_user['email']

s, res = post_json('http://localhost:8081/api/auth/login', {'email': assigned_vol_email, 'password': 'Password@123'})
assert s == 200
vol_token = res['token']
vol_id = res['userId']
print(f'Assigned Volunteer Login: {s} OK, ID={vol_id}, Email={assigned_vol_email}')

s, accept_res = post_json(f'http://localhost:8082/api/volunteer-assignments/{assignment_id}/accept', {}, vol_token)
print(f"Volunteer Accept: {s} OK, Status={accept_res.get('status')}")

print('--- Phase 10: Volunteer En Route ---')
s, en_route = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'EN_ROUTE_TO_DONOR'}, vol_token)
print(f"Status EN_ROUTE_TO_DONOR: {s} OK, Status={en_route.get('status')}")

print('--- Phase 11: Volunteer Reaches Donor (AT_DONOR) ---')
s, at_donor = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'AT_DONOR'}, vol_token)
print(f"Status AT_DONOR: {s} OK, Status={at_donor.get('status')}")

print('--- Phase 12: On-site Food Inspection ---')
s, insp = post_json('http://localhost:8082/api/inspections', {
    'donationId': donation_id,
    'pickupId': assignment_id,
    'foodName': 'Surplus Vegetable Pilaf and Dal Batch 2',
    'packagingCondition': 'EXCELLENT',
    'temperatureCondition': 'WARM',
    'packagingType': 'PROPER',
    'foodAppearance': 'FRESH',
    'remarks': 'Sealed insulated container, temperature compliant'
}, vol_token)
print(f"Food Inspection: {s} OK, Verification={insp.get('verificationStatus')}")
assert insp.get('verificationStatus') == 'SAFE'

print('--- Phase 13: Food Picked Up (PICKED_UP) ---')
s, picked_up = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'PICKED_UP'}, vol_token)
print(f"Status PICKED_UP: {s} OK, Status={picked_up.get('status')}")

print('--- Phase 14: En Route to NGO (IN_TRANSIT) ---')
s, in_transit = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'IN_TRANSIT'}, vol_token)
print(f"Status IN_TRANSIT: {s} OK, Status={in_transit.get('status')}")

print('--- Phase 15: Volunteer Reaches NGO (AT_NGO) ---')
s, at_ngo = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'AT_NGO'}, vol_token)
print(f"Status AT_NGO: {s} OK, Status={at_ngo.get('status')}")

print('--- Phase 16: NGO Receipt Verification (DELIVERED -> COMPLETED) ---')
s, delivered = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'DELIVERED'}, ngo_token)
print(f"Status DELIVERED: {s} OK, Status={delivered.get('status')}")

s, completed = patch_json(f'http://localhost:8082/api/donations/{donation_id}/status', {'status': 'COMPLETED'}, ngo_token)
print(f"Status COMPLETED: {s} OK, Status={completed.get('status')}, CompletedAt={completed.get('completedAt')}")

print('--- Phase 17: Donor Check Completed ---')
s, d_check = get_json(f'http://localhost:8082/api/donations/{donation_id}', donor_token)
print(f"Donor Donation Check: {s} OK, Final Status={d_check.get('status')}")

print('--- Phase 19: Volunteer Availability Reset Check ---')
s, v_check = get_json(f'http://localhost:8082/api/volunteers/{vol_id}', vol_token)
print(f"Volunteer Availability Check: {s} OK, isAvailable={v_check.get('isAvailable')}")
