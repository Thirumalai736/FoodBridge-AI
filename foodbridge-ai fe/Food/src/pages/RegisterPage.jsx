import { useState } from "react";
import { Link as RouterLink, useNavigate as useRouterNavigate } from "react-router-dom";
import { api } from "../services/api";
import { UserPlus, Sparkles, User, ShieldAlert, CheckCircle2, ChevronRight, Truck, Landmark, Eye, EyeOff, Camera } from "lucide-react";
import RegistrationMapPicker from "../components/RegistrationMapPicker";
import VolunteerSelfieModal from "../components/volunteer/VolunteerSelfieModal";
export default function RegisterPage() {
  const navigate = useRouterNavigate();
  const [role, setRole] = useState("DONOR");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [donorLocation, setDonorLocation] = useState(null);
  const [ngoLocation, setNgoLocation] = useState(null);
  const [volunteerLocation, setVolunteerLocation] = useState(null);
  const [donorDetails, setDonorDetails] = useState({
    organizationName: "",
    contactPerson: "",
    phone: "",
    address: "",
    donorType: "RESTAURANT"
  });
  const [ngoDetails, setNgoDetails] = useState({
    ngoName: "",
    registrationNumber: "",
    panNumber: "",
    authorizedPersonName: "",
    mobileNumber: "",
    contactPhone: "",
    address: "",
    state: "",
    district: "",
    capacityKg: "200",
    preferredCategories: ["VEG_MEALS", "COOKED_FOOD"]
  });
  const [verificationStatus, setVerificationStatus] = useState("IDLE");
  const [verificationError, setVerificationError] = useState(null);
  const [verifiedNgoInfo, setVerifiedNgoInfo] = useState(null);
  const formatExpiryDate = (dateStr) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
  };
  const updateNgoFields = (fields) => {
    setNgoDetails((prev) => ({ ...prev, ...fields }));
    if ("registrationNumber" in fields) {
      setVerificationStatus("IDLE");
      setVerificationError(null);
      setVerifiedNgoInfo(null);
    }
  };
  const handleVerifyNgo = async () => {
    if (!ngoDetails.registrationNumber.trim()) {
      setVerificationStatus("FAILED");
      setVerificationError("NGO Registration Number is required.");
      return;
    }
    setVerificationStatus("VERIFYING");
    setVerificationError(null);
    setVerifiedNgoInfo(null);
    try {
      const result = await api.auth.verifyNgo({
        registrationNumber: ngoDetails.registrationNumber.trim(),
        ngoName: ngoDetails.ngoName.trim(),
        authorizedPersonName: ngoDetails.authorizedPersonName.trim(),
        registeredEmail: email.trim(),
        registeredPhone: ngoDetails.mobileNumber.trim(),
        address: ngoDetails.address.trim()
      });
      if (result.verified) {
        setVerificationStatus("VERIFIED");
        setVerificationError(null);
        setVerifiedNgoInfo({
          ngoName: result.ngoName,
          registrationStatus: result.registrationStatus || "ACTIVE",
          message: result.message
        });
        setNgoDetails((prev) => ({
          ...prev,
          ngoName: result.ngoName || prev.ngoName
        }));
      } else {
        setVerificationStatus("FAILED");
        setVerificationError(result.message || "NGO verification failed.");
      }
    } catch (err) {
      setVerificationStatus("FAILED");
      setVerificationError(err.message || "NGO registration number not found in authorized registry.");
    }
  };
  const [volunteerDetails, setVolunteerDetails] = useState({
    fullName: "",
    phone: "",
    vehicleType: "TWO_WHEELER",
    vehicleNumber: "",
    idNumber: "",
    profilePhoto: ""
  });
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const sanitizePhoneInput = (val) => {
    const digitsOnly = val.replace(/[^0-9]/g, "");
    return digitsOnly.slice(0, 10);
  };
  const renderPhoneValidation = (phoneNum) => {
    if (!phoneNum) return null;
    const isValid = phoneNum.length === 10;
    return <div className="mt-1 space-y-0.5">
        <div className={`text-[11px] font-bold flex items-center gap-1 ${isValid ? "text-emerald-600" : "text-rose-600"}`}>
          <span>{isValid ? "\u2714 Valid Phone Number" : "\u2716 Enter a valid 10-digit mobile number"}</span>
        </div>
        {!isValid && <p className="text-[10px] text-rose-500 font-medium">
            Phone number must contain exactly 10 digits.
          </p>}
      </div>;
  };
  const renderPasswordValidation = (pwd) => {
    if (!pwd) return null;
    const isValid = pwd.length >= 6;
    return <div className={`text-[11px] mt-1 font-bold flex items-center gap-1 ${isValid ? "text-emerald-600" : "text-rose-600"}`}>
        <span>{isValid ? "\u2714 Password meets strength requirements" : "\u2716 Password must be at least 6 characters long."}</span>
      </div>;
  };
  const isFormValid = () => {
    if (!username.trim() || !email.trim() || password.length < 6) return false;
    if (role === "DONOR") {
      if (donorDetails.phone.length !== 10) return false;
      if (!donorLocation) return false;
      if (!donorDetails.organizationName.trim() || !donorDetails.contactPerson.trim()) return false;
    } else if (role === "NGO") {
      if (ngoDetails.mobileNumber.length !== 10) return false;
      if (!ngoLocation) return false;
      if (verificationStatus !== "VERIFIED") return false;
      if (!ngoDetails.ngoName.trim() || !ngoDetails.authorizedPersonName.trim()) return false;
    } else if (role === "VOLUNTEER") {
      if (volunteerDetails.phone.length !== 10) return false;
      if (!volunteerLocation) return false;
      if (!volunteerDetails.fullName.trim()) return false;
    }
    return true;
  };
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isFormValid()) return;
    setError(null);
    let detailsPayload = {};
    if (role === "DONOR") {
      detailsPayload = {
        ...donorDetails,
        latitude: donorLocation?.latitude,
        longitude: donorLocation?.longitude,
        streetAddress: donorLocation?.streetAddress,
        area: donorLocation?.area,
        city: donorLocation?.city,
        district: donorLocation?.district,
        state: donorLocation?.state,
        country: donorLocation?.country,
        pincode: donorLocation?.pincode
      };
    } else if (role === "NGO") {
      detailsPayload = {
        ...ngoDetails,
        latitude: ngoLocation?.latitude,
        longitude: ngoLocation?.longitude,
        streetAddress: ngoLocation?.streetAddress,
        area: ngoLocation?.area,
        city: ngoLocation?.city,
        district: ngoLocation?.district,
        state: ngoLocation?.state,
        country: ngoLocation?.country,
        pincode: ngoLocation?.pincode
      };
    } else if (role === "VOLUNTEER") {
      detailsPayload = {
        ...volunteerDetails,
        latitude: volunteerLocation?.latitude,
        longitude: volunteerLocation?.longitude,
        streetAddress: volunteerLocation?.streetAddress,
        area: volunteerLocation?.area,
        city: volunteerLocation?.city,
        district: volunteerLocation?.district,
        state: volunteerLocation?.state,
        country: volunteerLocation?.country,
        pincode: volunteerLocation?.pincode,
        address: volunteerLocation?.formattedAddress
      };
    }
    try {
      await api.auth.register({
        username,
        email,
        password: password,
        role,
        details: detailsPayload
      });
      setSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      setError(err.message || "Registration failed. Check inputs.");
    }
  };
  const handleCategoryCheckbox = (cat) => {
    const list = ngoDetails.preferredCategories;
    if (list.includes(cat)) {
      setNgoDetails({
        ...ngoDetails,
        preferredCategories: list.filter((item) => item !== cat)
      });
    } else {
      setNgoDetails({
        ...ngoDetails,
        preferredCategories: [...list, cat]
      });
    }
  };
  return <div className="max-w-3xl mx-auto px-4 py-16" id="register-container">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-sm space-y-8">
        
        <div className="space-y-2 border-b pb-6 border-slate-100">
          <div className="inline-flex items-center space-x-1 bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart India Hackathon Baseline</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserPlus className="w-8 h-8 text-primary" /> Register Platform Account
          </h1>
          <p className="text-slate-400 text-sm">
            Create standard profile credential logs for immediate logistics matching.
          </p>
        </div>

        {success ? <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-2xl text-center space-y-4 animate-scale-up">
            <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center mx-auto text-white">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="text-emerald-900 font-black text-xl block">Account Created Successfully!</span>
            <p className="text-sm text-emerald-700 max-w-md mx-auto leading-relaxed">
              Your profile is active. Redirecting you to login screen...
            </p>
            <RouterLink to="/login" className="text-xs text-primary font-bold inline-flex items-center gap-1 hover:underline pt-2">
              Jump to login screen manually <ChevronRight className="w-3.5 h-3.5" />
            </RouterLink>
          </div> : <form onSubmit={handleRegister} className="space-y-8">
            {error && <div className="bg-rose-50 border border-rose-100 text-rose-800 text-xs p-4 rounded-xl font-medium flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>}

            {
    /* Role Switches */
  }
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Select Portal Entity Type</label>
              <div className="grid grid-cols-3 gap-3">
                {["DONOR", "NGO", "VOLUNTEER"].map((r) => {
    const isActive = role === r;
    return <button
      key={r}
      type="button"
      onClick={() => setRole(r)}
      className={`px-4 py-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center gap-2 ${isActive ? "bg-slate-900 text-white border-slate-900 shadow-3xs" : "bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100"}`}
    >
                      {r === "DONOR" && <User className={`w-4 h-4 ${isActive ? "text-primary" : "text-slate-400"}`} />}
                      {r === "NGO" && <Landmark className={`w-4 h-4 ${isActive ? "text-sky-500" : "text-slate-400"}`} />}
                      {r === "VOLUNTEER" && <Truck className={`w-4 h-4 ${isActive ? "text-orange-500" : "text-slate-400"}`} />}
                      <span>{r}</span>
                    </button>;
  })}
              </div>
            </div>

            {
    /* Common Auth Fields */
  }
            <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
              <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Core Auth Credentials</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Username</label>
                  <input
    type="text"
    required
    value={username}
    onChange={(e) => setUsername(e.target.value)}
    placeholder="e.g. messmanager"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:border-primary focus:outline-none transition-all placeholder:text-slate-300"
  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Email Address</label>
                  <input
    type="email"
    required
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    placeholder="name@organization.com"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:border-primary focus:outline-none transition-all placeholder:text-slate-300"
  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Password</label>
                  <div className="relative">
                    <input
    type={showPassword ? "text" : "password"}
    required
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    placeholder="Password"
    className="w-full bg-white border border-slate-200 rounded-xl pl-3 pr-10 py-2 text-sm focus:border-primary focus:outline-none transition-all placeholder:text-slate-300"
  />
                    <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
  >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {renderPasswordValidation(password)}
                </div>
              </div>
            </div>

            {
    /* Role Specific Fields */
  }
            {role === "DONOR" && <div className="space-y-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 animate-scale-up">
                <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider block mb-2">Donor Profile Details</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Organization Name</label>
                    <input
    type="text"
    required
    value={donorDetails.organizationName}
    onChange={(e) => setDonorDetails({ ...donorDetails, organizationName: e.target.value })}
    placeholder="e.g. Bangalore Grand Catering"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
  />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Contact Person</label>
                    <input
    type="text"
    required
    value={donorDetails.contactPerson}
    onChange={(e) => setDonorDetails({ ...donorDetails, contactPerson: e.target.value })}
    placeholder="e.g. Anil Prasad"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
  />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Contact Phone</label>
                    <input
    type="text"
    required
    value={donorDetails.phone}
    onChange={(e) => setDonorDetails({ ...donorDetails, phone: sanitizePhoneInput(e.target.value) })}
    placeholder="e.g. 9876543210"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
  />
                    {renderPhoneValidation(donorDetails.phone)}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Donor Category</label>
                    <select
    value={donorDetails.donorType}
    onChange={(e) => setDonorDetails({ ...donorDetails, donorType: e.target.value })}
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary text-slate-700"
  >
                      <option value="RESTAURANT">Hotel / Restaurant Outlet</option>
                      <option value="HOSTEL">Educational / Hostel Mess</option>
                      <option value="CANTEEN">Institutional Canteen</option>
                      <option value="EVENT_ORGANIZER">Marriage/Event Organizer</option>
                      <option value="INDIVIDUAL">Individual Helper</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Pickup Location (Interactive Map)</label>
                  <RegistrationMapPicker
    initialFields={donorLocation}
    onLocationConfirm={(fields) => {
      setDonorLocation(fields);
      setDonorDetails((prev) => ({ ...prev, address: fields.formattedAddress }));
    }}
    onLocationReset={() => {
      setDonorLocation(null);
      setDonorDetails((prev) => ({ ...prev, address: "" }));
    }}
  />
                </div>
              </div>}

            {role === "NGO" && <div className="space-y-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 animate-scale-up">
                <div className="border-b pb-4 border-slate-200/60 mb-2">
                  <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider block">NGO Government Registry & Details</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Your organization must be verified against official government records before registering.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {
    /* NGO Legal Name */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">NGO Legal Name</label>
                    <input
    type="text"
    required
    value={ngoDetails.ngoName}
    onChange={(e) => updateNgoFields({ ngoName: e.target.value })}
    placeholder="e.g. Helping Hands Foundation"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary"
  />
                  </div>

                  {
    /* Government Registration Code */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Government Registration Number</label>
                    <input
    type="text"
    required
    value={ngoDetails.registrationNumber}
    onChange={(e) => updateNgoFields({ registrationNumber: e.target.value })}
    placeholder="e.g. NGO-10001"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary font-mono"
  />
                  </div>
                </div>

                {
    /* Verification Section */
  }
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans">
                    <div className="space-y-0.5">
                      <span className="text-xs font-extrabold text-slate-700">Official Status Check</span>
                      <p className="text-[10px] text-slate-400 leading-tight">Click verify to authorize this NGO against government databases.</p>
                    </div>
                    <button
    type="button"
    onClick={handleVerifyNgo}
    disabled={verificationStatus === "VERIFYING"}
    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all shrink-0 cursor-pointer ${verificationStatus === "VERIFYING" ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-secondary hover:bg-secondary-hover text-white shadow-3xs"}`}
  >
                      Verify NGO
                    </button>
                  </div>

                  {verificationStatus === "VERIFYING" && <div className="text-xs text-secondary font-bold animate-pulse flex items-center gap-2 mt-2 bg-blue-50/50 border border-blue-100 px-3 py-2.5 rounded-xl" id="verifying-status">
                      <div className="w-4 h-4 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
                      <span>Verifying Government Registration...</span>
                    </div>}
                  {verificationStatus === "VERIFIED" && verifiedNgoInfo && <div className="text-xs text-emerald-900 flex flex-col gap-1 mt-2 bg-emerald-50 border border-emerald-200 p-4 rounded-xl shadow-xs" id="verified-status">
                      <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-800 mb-1">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>✓ Verified against FoodBridge Authorized NGO Registry</span>
                      </div>
                      <div className="space-y-1 pl-6">
                        <div className="text-sm font-bold text-slate-800">{verifiedNgoInfo.ngoName}</div>
                        <div className="text-slate-600 text-[11px]">
                          Registration Status: <span className="font-extrabold text-emerald-700">{verifiedNgoInfo.registrationStatus}</span>
                        </div>
                      </div>
                    </div>}
                  {verificationStatus === "FAILED" && <div className="text-xs text-rose-900 flex flex-col gap-1.5 mt-2 bg-rose-50 border border-rose-200 p-4 rounded-xl shadow-xs" id="failed-status">
                      <div className="flex items-center gap-1.5 text-sm font-extrabold text-rose-800">
                        <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                        <span>✗ {verificationError || "NGO Registration Number Not Found"}</span>
                      </div>
                    </div>}
                </div>

                <div className="grid sm:grid-cols-2 gap-4 font-sans">
                  {
    /* PAN Number (Optional) */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">PAN Number (Optional)</label>
                    <input
    type="text"
    value={ngoDetails.panNumber}
    onChange={(e) => updateNgoFields({ panNumber: e.target.value })}
    placeholder="e.g. ABCDE1234F"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary font-mono"
  />
                  </div>

                  {
    /* Authorized Person Name */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Authorized Person Name</label>
                    <input
    type="text"
    required
    value={ngoDetails.authorizedPersonName}
    onChange={(e) => updateNgoFields({ authorizedPersonName: e.target.value })}
    placeholder="e.g. Dr. Ramesh Patel"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary"
  />
                  </div>

                  {
    /* Mobile Number */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Mobile Number</label>
                    <input
    type="text"
    required
    value={ngoDetails.mobileNumber}
    onChange={(e) => updateNgoFields({ mobileNumber: sanitizePhoneInput(e.target.value), contactPhone: sanitizePhoneInput(e.target.value) })}
    placeholder="e.g. 9876543210"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary"
  />
                    {renderPhoneValidation(ngoDetails.mobileNumber)}
                  </div>

                  {
    /* Depot Storage Capacity (KG) */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Depot Storage Capacity (KG)</label>
                    <input
    type="number"
    required
    value={ngoDetails.capacityKg}
    onChange={(e) => updateNgoFields({ capacityKg: e.target.value })}
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary"
  />
                  </div>

                  {
    /* State */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">State</label>
                    <input
    type="text"
    required
    value={ngoDetails.state}
    onChange={(e) => updateNgoFields({ state: e.target.value })}
    placeholder="e.g. Karnataka"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary bg-slate-50/50"
    readOnly
  />
                  </div>

                  {
    /* District */
  }
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">District</label>
                    <input
    type="text"
    required
    value={ngoDetails.district}
    onChange={(e) => updateNgoFields({ district: e.target.value })}
    placeholder="e.g. Bangalore Urban"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-secondary bg-slate-50/50"
    readOnly
  />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Depot Location (Interactive Map)</label>
                  <RegistrationMapPicker
    initialFields={ngoLocation}
    onLocationConfirm={(fields) => {
      setNgoLocation(fields);
      updateNgoFields({
        address: fields.formattedAddress,
        state: fields.state,
        district: fields.district
      });
    }}
    onLocationReset={() => {
      setNgoLocation(null);
      updateNgoFields({
        address: "",
        state: "",
        district: ""
      });
    }}
  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Pantry/Depot Delivery Address</label>
                  <textarea
    required
    value={ngoDetails.address}
    onChange={(e) => updateNgoFields({ address: e.target.value })}
    placeholder="Auto-populated by placing pin on map..."
    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:border-secondary bg-slate-50/50"
    rows={2}
    readOnly
  />
                </div>

                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Preferred Redistribution Categories</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {["VEG_MEALS", "NON_VEG_MEALS", "COOKED_FOOD", "BAKERY", "GROCERIES"].map((cat) => <label key={cat} className="flex items-center space-x-2 text-xs bg-white border border-slate-200 p-3 rounded-xl cursor-pointer hover:bg-slate-50/55 font-bold text-slate-700">
                        <input
    type="checkbox"
    checked={ngoDetails.preferredCategories.includes(cat)}
    onChange={() => handleCategoryCheckbox(cat)}
    className="rounded text-primary focus:ring-primary w-4 h-4 border-slate-300"
  />
                        <span>{cat.replace("_", " ")}</span>
                      </label>)}
                  </div>
                </div>
              </div>}

            {role === "VOLUNTEER" && <div className="space-y-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 animate-scale-up">
                <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider block mb-2">Volunteer Profile & Transit Details</h3>
                
                {
    /* Photo Selfie Picker */
  }
                <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {volunteerDetails.profilePhoto ? <img
    src={volunteerDetails.profilePhoto}
    alt="Volunteer Selfie"
    className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs shrink-0"
  /> : <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xs border border-emerald-200 shrink-0">
                        <Camera className="w-6 h-6" />
                      </div>}
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Profile Photo / Selfie</h4>
                      <p className="text-[11px] text-slate-500">Take a live selfie camera photo or upload an image file (JPG, PNG, WEBP, up to 5MB)</p>
                    </div>
                  </div>

                  <button
    type="button"
    onClick={() => setShowSelfieModal(true)}
    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center gap-2 cursor-pointer shrink-0"
  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{volunteerDetails.profilePhoto ? "Change Photo" : "Take Selfie / Upload"}</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Full Legal Name</label>
                    <input
    type="text"
    required
    value={volunteerDetails.fullName}
    onChange={(e) => setVolunteerDetails({ ...volunteerDetails, fullName: e.target.value })}
    placeholder="e.g. Samuel George"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
  />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Contact Phone</label>
                    <input
    type="text"
    required
    value={volunteerDetails.phone}
    onChange={(e) => setVolunteerDetails({ ...volunteerDetails, phone: sanitizePhoneInput(e.target.value) })}
    placeholder="e.g. 9876543210"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
  />
                    {renderPhoneValidation(volunteerDetails.phone)}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Vehicle Type</label>
                    <select
    value={volunteerDetails.vehicleType}
    onChange={(e) => setVolunteerDetails({ ...volunteerDetails, vehicleType: e.target.value })}
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold focus:outline-none focus:border-orange-500 text-slate-700"
  >
                      <option value="TWO_WHEELER">Two Wheeler (Bike/Scooter)</option>
                      <option value="THREE_WHEELER">Three Wheeler (Auto-Cargo)</option>
                      <option value="FOUR_WHEELER">Four Wheeler (Car/Utility)</option>
                      <option value="NONE">No Transport (Pedestrian/Bus)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Vehicle Registration Number</label>
                    <input
    type="text"
    value={volunteerDetails.vehicleNumber}
    onChange={(e) => setVolunteerDetails({ ...volunteerDetails, vehicleNumber: e.target.value.toUpperCase() })}
    placeholder="e.g. KA-01-AB-1234"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 uppercase font-mono font-semibold"
  />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Government ID Number (Aadhaar / DL)</label>
                    <input
    type="text"
    value={volunteerDetails.idNumber}
    onChange={(e) => setVolunteerDetails({ ...volunteerDetails, idNumber: e.target.value })}
    placeholder="e.g. 1234 5678 9012"
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
  />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Base Location (Interactive Map)</label>
                  <RegistrationMapPicker
    initialFields={volunteerLocation}
    onLocationConfirm={(fields) => {
      setVolunteerLocation(fields);
    }}
    onLocationReset={() => {
      setVolunteerLocation(null);
    }}
  />
                </div>
              </div>}

            <button
    type="submit"
    disabled={!isFormValid()}
    className={`w-full py-4 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all text-center shadow-3xs ${!isFormValid() ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-200" : "bg-primary hover:bg-primary-hover text-white cursor-pointer"}`}
  >
              Sign Up As {role}
            </button>
          </form>}

        <div className="text-xs text-slate-400 border-t border-slate-100 pt-6 text-center">
          Already registered?{" "}
          <RouterLink to="/login" className="text-primary font-bold hover:underline">
            Log in to your account
          </RouterLink>
        </div>
      </div>

      <VolunteerSelfieModal
    isOpen={showSelfieModal}
    onClose={() => setShowSelfieModal(false)}
    currentPhotoUrl={volunteerDetails.profilePhoto}
    onPhotoSaved={(newPhotoUrl) => {
      setVolunteerDetails({ ...volunteerDetails, profilePhoto: newPhotoUrl });
    }}
  />
    </div>;
}
