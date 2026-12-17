import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector, updateUserPartial, logout } from "../store";
import { api } from "../services/api";
import {
  Brain,
  Map,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Leaf,
  Menu,
  X,
  Sparkles,
  ChevronLeft,
  ShieldCheck,
  Bell,
  BellRing,
  Check,
  Clock,
  Home,
  Package,
  Truck,
  Globe,
  FileText,
  User,
  Building2,
  Inbox,
  ClipboardList,
  Building,
  Target,
  PackageCheck,
  TrendingUp,
  History,
  Shield,
  Bot,
  Camera
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
export default function DashboardLayout({ user: userProp, activeTab, setActiveTab, children }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const user = useMemo(
    () => ({ ...reduxUser, ...userProp }),
    [reduxUser, userProp]
  );

  const fileInputRef = useRef(null);
  const userId = user?.id || user?.profileId;
  const isDonor = user?.role === "DONOR";
  const isNgo = user?.role === "NGO";
  const isVolunteer = user?.role === "VOLUNTEER";
  const isAdmin = user?.role === "ADMIN";
  const photoStorageKey = userId
    ? isDonor
      ? `foodbridge_donor_profile_photo_${userId}`
      : isNgo
      ? `foodbridge_ngo_profile_photo_${userId}`
      : isVolunteer
      ? `foodbridge_volunteer_profile_photo_${userId}`
      : isAdmin
      ? `foodbridge_admin_profile_photo_${userId}`
      : `foodbridge_profile_photo_${userId}`
    : null;
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [imgError, setImgError] = useState(false);

  const getInitials = (name) => {
    if (!name) return "FB";
    const parts = String(name).trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return String(name).trim().slice(0, 2).toUpperCase();
  };

  const userPhoto =
    user?.profilePhoto ||
    user?.profilePhotoUrl ||
    user?.profile_photo_url ||
    user?.profileImage ||
    null;

  useEffect(() => {
    if (userPhoto) {
      setProfilePhoto(userPhoto);
      setImgError(false);
      return;
    }
    if (photoStorageKey) {
      try {
        const saved = localStorage.getItem(photoStorageKey);
        setProfilePhoto(saved || null);
        setImgError(false);
      } catch (err) {
        setProfilePhoto(null);
        setImgError(false);
      }
      return;
    }
    setProfilePhoto(null);
    setImgError(false);
  }, [userPhoto, photoStorageKey]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please select an image smaller than 5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result;
      if (dataUrl) {
        setProfilePhoto(dataUrl);
        setImgError(false);
        if (photoStorageKey) {
          try {
            localStorage.setItem(photoStorageKey, dataUrl);
          } catch (err) {
            console.error("Failed to save profile photo to localStorage:", err);
          }
        }
        try {
          await api.profile.update({ profilePhoto: dataUrl });
          dispatch(updateUserPartial({ profilePhoto: dataUrl }));
        } catch (err) {
          console.error("Failed to update profile photo on server:", err);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const donorOrgName = user?.organizationName || user?.organization || user?.orgName || user?.fullName || user?.name || "Donor Organization";
  const ngoOrgName = user?.ngoName || user?.organizationName || user?.organization || user?.orgName || user?.fullName || user?.name || "NGO Organization";
  const volunteerName = user?.fullName || user?.name || user?.username || "Volunteer Member";
  const adminName = user?.fullName || user?.name || user?.username || "System Administrator";

  const displayName = isDonor ? donorOrgName : isNgo ? ngoOrgName : (user?.role === "VOLUNTEER" ? volunteerName : adminName);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredItemId, setHoveredItemId] = useState(null);
  const [hoveredFooterId, setHoveredFooterId] = useState(null);
  const [notificationsList, setNotificationsList] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);
  useEffect(() => {
    if (!userId) return;
    let stopPolling = false;
    let intervalId = null;
    const fetchNotifications = () => {
      if (stopPolling || !api?.notifications?.getAll) return;
      try {
        const p = api.notifications.getAll();
        if (p && typeof p.then === "function") {
          p.then((data) => {
            if (Array.isArray(data)) setNotificationsList(data);
          }).catch((err) => {
            console.warn("Failed to update notification alerts passive channel:", err);
            if (err?.status === 401 || err?.status === 403) {
              stopPolling = true;
              if (intervalId) clearInterval(intervalId);
            }
          });
        }
      } catch (err) {
        console.warn("Failed to query passive alerts:", err);
      }
    };
    fetchNotifications();
    intervalId = setInterval(fetchNotifications, 5e3);
    return () => {
      stopPolling = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [userId]);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const unreadCount = notificationsList.filter((n) => !n.read).length;
  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setNotificationsList((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };
  const handleMarkSingleRead = async (id) => {
    try {
      await api.notifications.markRead(id);
      setNotificationsList((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem("foodbridge_sidebar_collapsed");
    if (saved !== null) {
      return saved === "true";
    }
    if (typeof window !== "undefined") {
      const width = window.innerWidth;
      if (width >= 768 && width < 1024) {
        return true;
      }
    }
    return false;
  });
  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setWindowWidth(width);
      const saved = localStorage.getItem("foodbridge_sidebar_collapsed");
      if (saved === null) {
        if (width >= 768 && width < 1024) {
          setIsCollapsed(true);
        } else if (width >= 1024) {
          setIsCollapsed(false);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  const isMobile = windowWidth < 768;
  const handleAvatarClick = () => {
    const cleanRole = (user?.role || "").toUpperCase();
    if (cleanRole === "DONOR") {
      if (setActiveTab) setActiveTab("dashboard");
      navigate("/donor");
    } else if (cleanRole === "NGO") {
      if (setActiveTab) setActiveTab("dashboard");
      navigate("/ngo");
    } else if (cleanRole === "VOLUNTEER") {
      if (setActiveTab) setActiveTab("dashboard");
      navigate("/volunteer");
    } else if (cleanRole === "ADMIN") {
      if (setActiveTab) setActiveTab("dashboard");
      navigate("/admin");
    }
  };
  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };
  const toggleSidebar = () => {
    if (isMobile) {
      setMobileOpen(!mobileOpen);
    } else {
      setIsCollapsed((prev) => {
        const next = !prev;
        localStorage.setItem("foodbridge_sidebar_collapsed", String(next));
        return next;
      });
    }
  };
  const getNavItemsForRole = (role) => {
    const cleanRole = (role || "").toUpperCase();
    if (cleanRole === "DONOR") {
      return [
        { id: "dashboard", label: "Home", icon: Home },
        { id: "donations", label: "Donation Center", icon: Package },
        { id: "volunteers", label: "Delivery Tracking", icon: Truck },
        { id: "predictions", label: "AI Insights", icon: Brain },
        { id: "analytics", label: "My Impact", icon: Globe },
        { id: "settings", label: "My Profile", icon: User }
      ];
    } else if (cleanRole === "NGO") {
      return [
        { id: "dashboard", label: "NGO Command Center", icon: Building2 },
        { id: "donations", label: "Incoming Donations", icon: Inbox },
        { id: "volunteers", label: "Delivery Monitoring", icon: Truck },
        { id: "predictions", label: "AI Recommendations", icon: Brain },
        { id: "analytics", label: "NGO Performance", icon: BarChart3 },
        { id: "settings", label: "NGO Profile", icon: Building }
      ];
    } else if (cleanRole === "VOLUNTEER") {
      return [
        { id: "dashboard", label: "Mission Control", icon: Target },
        { id: "assignments", label: "Pickup Requests", icon: PackageCheck },
        { id: "volunteers", label: "My Deliveries", icon: Truck },
        { id: "predictions", label: "Smart Navigation", icon: Map },
        { id: "analytics", label: "Performance", icon: TrendingUp },
        { id: "reports", label: "Delivery History", icon: History },
        { id: "settings", label: "Volunteer Profile", icon: User }
      ];
    } else {
      return [
        { id: "dashboard", label: "Control Center", icon: Shield },
        { id: "users", label: "User Management", icon: Users },
        { id: "ngos", label: "NGO Management", icon: Building2 },
        { id: "volunteers", label: "Volunteer Management", icon: Truck },
        { id: "donations", label: "Donation Monitoring", icon: Package },
        { id: "predictions", label: "AI Monitoring", icon: Bot },
        { id: "analytics", label: "System Analytics", icon: BarChart3 },
        { id: "reports", label: "System Reports", icon: FileText },
        { id: "settings", label: "Administrator Profile", icon: Settings }
      ];
    }
  };
  const navItems = getNavItemsForRole(user?.role);
  return <div className="min-h-screen bg-[#F8FAFC] flex relative font-sans" id="saas-main-dashboard">
      
      {
    /* Mobile Sidebar Backdrop Overlay */
  }
      <AnimatePresence>
        {isMobile && mobileOpen && <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 0.4 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 bg-black/60 z-45"
    onClick={() => setMobileOpen(false)}
  />}
      </AnimatePresence>

      {
    /* Collapsible Sidebar Navigation - PREMIUM LIGHT THEME */
  }
      <motion.aside
    animate={{
      x: isMobile ? mobileOpen ? 0 : "-100%" : 0,
      width: isMobile ? 280 : isCollapsed ? 80 : 280
    }}
    transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
    className={`
          fixed inset-y-0 left-0 bg-[#FFFFFF] text-[#111827] border-r border-[#E5E7EB] flex flex-col z-50 pb-6 shadow-sm
          md:sticky md:top-0 md:h-screen md:flex shrink-0 ${isCollapsed ? "overflow-visible" : "overflow-hidden"}
        `}
    id="dashboard-sidebar"
  >
        
        {
    /* Brand / Header */
  }
        <div className={`h-16 flex items-center border-b border-[#E5E7EB] transition-all duration-300 ${isCollapsed && !isMobile ? "justify-center px-0" : "justify-between px-6"}`}>
          <Link to="/" className="flex items-center space-x-2.5">
            <div className="w-8.5 h-8.5 rounded-lg bg-[#22C55E]/10 flex items-center justify-center border border-[#22C55E]/20 shrink-0">
              <Leaf className="h-4.5 w-4.5 text-[#22C55E]" />
            </div>
            {(!isCollapsed || isMobile) && <span className="font-extrabold text-sm tracking-tight text-[#111827] flex items-center whitespace-nowrap">
                FoodBridge <span className="bg-[#22C55E]/10 text-[#16A34A] text-[9px] font-bold px-1.5 py-0.5 rounded ml-1 border border-[#22C55E]/20">AI</span>
              </span>}
          </Link>
          
          {isMobile ? <button
    onClick={() => setMobileOpen(false)}
    className="p-1 rounded-lg hover:bg-slate-100 text-[#6B7280] cursor-pointer"
  >
              <X className="h-5 w-5" />
            </button> : !isCollapsed && <button
    onClick={toggleSidebar}
    className="p-1 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-[#6B7280] cursor-pointer"
    title="Collapse Sidebar"
  >
                <ChevronLeft className="h-4 w-4" />
              </button>}
        </div>

        {/* Current Active User Profile Segment - REDESIGNED */}
        <div className="px-3.5">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <AnimatePresence mode="wait">
            {!isCollapsed || isMobile ? <motion.div
    key="expanded-profile"
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    transition={{ duration: 0.2 }}
    className="p-4 my-4 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-[#F1F5F9] flex flex-col gap-3 overflow-hidden"
  >
                <div className="flex items-center gap-3">
                  {/* Avatar with ring & green glow */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="relative shrink-0 cursor-pointer group"
                    title="Click to select profile photo"
                  >
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#22C55E]/20 to-[#4ADE80]/10 flex items-center justify-center border border-[#22C55E]/30 font-mono text-[#16A34A] text-sm font-bold shadow-xs group-hover:border-[#22C55E] transition-colors overflow-hidden relative">
                      {profilePhoto && !imgError ? (
                        <img
                          src={profilePhoto}
                          alt={displayName}
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <span>{getInitials(displayName)}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      title="Change Profile Photo"
                      className="absolute -bottom-1 -right-1 p-1 bg-white border border-[#22C55E]/40 rounded-full shadow-2xs text-[#16A34A] hover:bg-[#DCFCE7] transition-all cursor-pointer z-10"
                    >
                      <Camera className="w-2.5 h-2.5" />
                    </button>

                    {/* Green Online Status Dot (hidden for Volunteer role) */}
                    {!isVolunteer && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-white flex items-center justify-center z-20" title="Online" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0" onClick={handleAvatarClick} style={{ cursor: "pointer" }}>
                    <div className="flex items-center gap-1">
                      <h4 className="text-xs font-semibold text-[#111827] truncate">
                        {displayName}
                      </h4>
                      <ShieldCheck className="h-4 w-4 text-[#22C55E] shrink-0" title="Verified Partner" />
                    </div>
                    
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] text-[#16A34A] uppercase tracking-wider font-extrabold font-mono px-2 py-0.5 rounded-md bg-[#DCFCE7] border border-[#22C55E]/20">
                        {user?.role || "PARTNER"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Online</span>
                    </div>
                  </div>
                </div>
              </motion.div> : <motion.div
    key="collapsed-profile"
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.8 }}
    transition={{ duration: 0.2 }}
    className="p-3 my-4 flex justify-center"
  >
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="relative group cursor-pointer"
                  title="Click to select profile photo"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#22C55E]/20 to-[#4ADE80]/10 flex items-center justify-center border border-[#22C55E]/30 font-mono text-[#16A34A] text-sm font-bold shadow-xs group-hover:border-[#22C55E] transition-colors overflow-hidden">
                    {profilePhoto && !imgError ? (
                      <img
                        src={profilePhoto}
                        alt={displayName}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    ) : (
                      <span>{getInitials(displayName)}</span>
                    )}
                  </div>
                  
                  {/* Green Online Status Dot (hidden for Volunteer role) */}
                  {!isVolunteer && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-white flex items-center justify-center z-20" title="Online" />
                  )}
                  
                  {/* Tooltip for profile */}
                  <div className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-950 text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 border border-slate-800">
                    {displayName} ({user?.role || "GUEST"})
                  </div>
                </div>
              </motion.div>}
          </AnimatePresence>
        </div>

        {
    /* Navigation Categories */
  }
        <nav className="flex-grow px-3.5 space-y-2.5 overflow-y-auto">
          {navItems.map((item) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return <div
      className="relative flex justify-center w-full"
      onMouseEnter={() => setHoveredItemId(item.id)}
      onMouseLeave={() => setHoveredItemId(null)}
      key={item.id}
    >
                <button
      onClick={() => {
        setActiveTab(item.id);
        setMobileOpen(false);
      }}
      className={`group relative flex items-center rounded-xl transition-all duration-200 cursor-pointer text-left ${isCollapsed && !isMobile ? "w-12 h-12 justify-center" : "w-full gap-3.5 pl-[14px] pr-[18px] py-[14px]"} ${active ? "bg-[#DCFCE7] text-[#166534] border-l-4 border-[#22C55E] rounded-l-none font-semibold shadow-2xs" : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] bg-transparent border-l-4 border-l-transparent font-medium"}`}
    >
                  <Icon className={`h-[22px] w-[22px] shrink-0 transition-colors duration-200 ${active ? "text-[#22C55E]" : "text-[#6B7280] group-hover:text-[#22C55E]"}`} />
                  
                  {(!isCollapsed || isMobile) && <span className="whitespace-nowrap text-[13px] tracking-normal leading-none font-medium">
                      {item.label}
                    </span>}
                </button>

                {
      /* Custom animated tooltip in collapsed mode */
    }
                <AnimatePresence>
                  {isCollapsed && !isMobile && hoveredItemId === item.id && <motion.div
      initial={{ opacity: 0, x: -8, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -8, scale: 0.95 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="absolute left-[72px] top-1/2 -translate-y-1/2 bg-slate-950 text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-md z-50 whitespace-nowrap pointer-events-none border border-slate-800"
    >
                      <div className="flex items-center gap-1.5">
                        <span>{item.label}</span>
                        {active && <span className="w-1 h-1 rounded-full bg-[#22C55E]" />}
                      </div>
                    </motion.div>}
                </AnimatePresence>
              </div>;
  })}
        </nav>

        {
    /* Footer actions with elegant line divider */
  }
        <div className="px-3.5 pt-4 border-t border-[#E5E7EB] space-y-2.5">
          {
    /* Public Site Link */
  }
          <div
    className="relative flex justify-center w-full"
    onMouseEnter={() => setHoveredFooterId("public")}
    onMouseLeave={() => setHoveredFooterId(null)}
  >
            <Link
    to="/"
    className={`group relative flex items-center rounded-xl transition-all duration-200 cursor-pointer ${isCollapsed && !isMobile ? "w-12 h-12 justify-center" : "w-full gap-3.5 pl-[14px] pr-[18px] py-[12px]"} text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]`}
  >
              <Sparkles className="h-[22px] w-[22px] text-[#22C55E] shrink-0" />
              {(!isCollapsed || isMobile) && <span className="whitespace-nowrap text-[13px] font-medium leading-none">
                  Public Site
                </span>}
            </Link>

            {
    /* Custom Tooltip */
  }
            <AnimatePresence>
              {isCollapsed && !isMobile && hoveredFooterId === "public" && <motion.div
    initial={{ opacity: 0, x: -8, scale: 0.95 }}
    animate={{ opacity: 1, x: 0, scale: 1 }}
    exit={{ opacity: 0, x: -8, scale: 0.95 }}
    transition={{ duration: 0.15, ease: "easeOut" }}
    className="absolute left-[72px] top-1/2 -translate-y-1/2 bg-slate-950 text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-md z-50 whitespace-nowrap pointer-events-none border border-slate-800"
  >
                  Public Site
                </motion.div>}
            </AnimatePresence>
          </div>

          {
    /* Sign Out Button */
  }
          <div
    className="relative flex justify-center w-full"
    onMouseEnter={() => setHoveredFooterId("logout")}
    onMouseLeave={() => setHoveredFooterId(null)}
  >
            <button
    onClick={handleLogout}
    className={`group relative flex items-center rounded-xl transition-all duration-200 cursor-pointer text-left ${isCollapsed && !isMobile ? "w-12 h-12 justify-center" : "w-full gap-3.5 pl-[14px] pr-[18px] py-[12px]"} text-rose-600 hover:bg-rose-50 hover:text-rose-700`}
  >
              <LogOut className="h-[22px] w-[22px] text-rose-500 shrink-0" />
              {(!isCollapsed || isMobile) && <span className="whitespace-nowrap text-[13px] font-medium leading-none">
                  Sign Out
                </span>}
            </button>

            {
    /* Custom Tooltip */
  }
            <AnimatePresence>
              {isCollapsed && !isMobile && hoveredFooterId === "logout" && <motion.div
    initial={{ opacity: 0, x: -8, scale: 0.95 }}
    animate={{ opacity: 1, x: 0, scale: 1 }}
    exit={{ opacity: 0, x: -8, scale: 0.95 }}
    transition={{ duration: 0.15, ease: "easeOut" }}
    className="absolute left-[72px] top-1/2 -translate-y-1/2 bg-slate-950 text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-md z-50 whitespace-nowrap pointer-events-none border border-slate-800"
  >
                  Sign Out
                </motion.div>}
            </AnimatePresence>
          </div>
        </div>
      </motion.aside>

      {
    /* Main Panel Area */
  }
      <main className="flex-1 flex flex-col md:h-screen md:overflow-y-auto" id="dashboard-main-content">
        
        {
    /* Unified Responsive Top Header */
  }
        <div className="bg-white border-b border-[#E5E7EB] px-6 py-3.5 flex items-center justify-between shadow-3xs z-30 shrink-0">
          <div className="flex items-center space-x-3">
            {
    /* Hamburger button */
  }
            <button
    onClick={toggleSidebar}
    className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer"
    title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
  >
              <Menu className="h-4.5 w-4.5" />
            </button>
            
            {
    /* Breadcrumb / Title */
  }
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
              <span className="text-slate-400 capitalize">{user?.role?.toLowerCase()} Portal</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-800 capitalize font-bold">{activeTab}</span>
            </div>
          </div>

          {
    /* Quick Actions / Profile summary */
  }
          <div className="flex items-center space-x-4">
            <Link
    to="/"
    className="text-xs font-semibold text-slate-600 hover:text-[#22C55E] flex items-center gap-1.5 transition-colors"
  >
              <Sparkles className="h-3.5 w-3.5 text-[#22C55E]" />
              <span className="hidden sm:inline">Go to Public Site</span>
            </Link>

            <div className="h-4 w-px bg-slate-200" />

            {
    /* Notification Center Dropdown */
  }
            <div className="relative" ref={dropdownRef}>
              <button
    onClick={() => setShowNotifications(!showNotifications)}
    className="relative p-2 text-slate-500 hover:text-[#22C55E] hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
    title="View Real-Time Alerts"
  >
                {unreadCount > 0 ? <>
                    <BellRing className="w-5 h-5 text-[#22C55E] animate-bounce" />
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
                      {unreadCount}
                    </span>
                  </> : <Bell className="w-5 h-5" />}
              </button>

              <AnimatePresence>
                {showNotifications && <motion.div
    initial={{ opacity: 0, y: 10, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 10, scale: 0.95 }}
    transition={{ duration: 0.15 }}
    className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden flex flex-col"
  >
                    {
    /* Header */
  }
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <span>Rescue Feed Alerts</span>
                          {unreadCount > 0 && <span className="bg-red-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                              {unreadCount} New
                            </span>}
                        </h4>
                        <p className="text-[10px] text-slate-400 font-medium">Real-time status updates</p>
                      </div>
                      {unreadCount > 0 && <button
    onClick={handleMarkAllRead}
    className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 cursor-pointer"
  >
                          <Check className="w-3.5 h-3.5" /> Mark all read
                        </button>}
                    </div>

                    {
    /* Notification List Container */
  }
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {notificationsList.length === 0 ? <div className="p-8 text-center space-y-2">
                          <Bell className="w-6 h-6 text-slate-300 mx-auto" />
                          <p className="font-bold text-xs text-slate-700">All caught up!</p>
                          <p className="text-[10px] text-slate-400 max-w-[180px] mx-auto">No pending transit notifications logged for your account.</p>
                        </div> : notificationsList.map((notif) => <div
    key={notif.id}
    onClick={() => handleMarkSingleRead(notif.id)}
    className={`p-4 text-left hover:bg-slate-50 transition-all cursor-pointer flex gap-3 ${!notif.read ? "bg-emerald-50/20 font-medium border-l-2 border-[#22C55E]" : ""}`}
  >
                            <div className="space-y-1 flex-grow">
                              <div className="flex justify-between items-start gap-2">
                                <span className={`text-[10px] font-bold ${!notif.read ? "text-emerald-800" : "text-slate-800"}`}>
                                  {notif.title}
                                </span>
                                <span className="text-[8px] text-slate-400 font-mono flex items-center gap-1 shrink-0">
                                  <Clock className="w-2.5 h-2.5" />
                                  {notif.createdAt && !isNaN(new Date(notif.createdAt).getTime()) ? new Date(notif.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
                                </span>
                              </div>
                              <p className="text-[10.5px] text-slate-500 leading-relaxed font-normal">
                                {notif.message}
                              </p>
                            </div>
                          </div>)}
                    </div>

                    {
    /* Footer */
  }
                    <div className="p-2 border-t border-slate-100 text-center bg-slate-50/35">
                      <span className="text-[9px] text-slate-400 font-mono tracking-wider uppercase font-bold">
                        FoodBridge Real-Time Network
                      </span>
                    </div>
                  </motion.div>}
              </AnimatePresence>
            </div>
            
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            
            <div onClick={handleAvatarClick} className="hidden sm:flex items-center space-x-2 cursor-pointer group" title="Go to Home Dashboard">
              <div className="w-6 h-6 rounded-md bg-[#22C55E]/10 flex items-center justify-center border border-[#22C55E]/20 group-hover:border-[#22C55E] font-mono text-[#16A34A] text-[10px] font-bold transition-colors overflow-hidden">
                {(isDonor || isNgo) && profilePhoto ? (
                  <img src={profilePhoto} alt={displayName} className="w-full h-full object-cover rounded-md" />
                ) : (
                  <span>{user?.name ? user.name.slice(0, 2).toUpperCase() : "FB"}</span>
                )}
              </div>
              <span className="text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">
                {displayName}
              </span>
            </div>
          </div>
        </div>

        {
    /* Content Render Area with smooth slide up transition */
  }
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
    key={activeTab}
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -15 }}
    transition={{ duration: 0.25, ease: "easeOut" }}
    className="h-full w-full"
  >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>;
}
