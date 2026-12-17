import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppSelector, useAppDispatch, logout } from "../store";
import { normalizeRole } from "../utils/role";
import { Leaf, User, ShoppingBag, LogOut, CheckSquare, Plus, Users, BarChart3, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
export default function Navbar() {
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (location.pathname !== "/") {
      setActiveSection("");
      return;
    }
    const handleScroll = () => {
      if (window.scrollY < 80) {
        setActiveSection("home");
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    const sections = ["home", "how-it-works", "partners", "impact", "volunteer", "contact"];
    const observerOptions = {
      root: null,
      rootMargin: "-25% 0px -55% 0px",
      threshold: 0
    };
    const handleIntersection = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && window.scrollY >= 80) {
          setActiveSection(entry.target.id);
        }
      });
    };
    const observer = new IntersectionObserver(handleIntersection, observerOptions);
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
      }
    });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, [location.pathname]);
  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };
  const handleNavClick = (e, sectionId) => {
    setIsMobileMenuOpen(false);
    if (sectionId === "home") {
      if (location.pathname === "/") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        navigate("/");
      }
      return;
    }
    e.preventDefault();
    if (location.pathname !== "/") {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 250);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };
  const navItems = [
    { id: "home", label: "Home" },
    { id: "how-it-works", label: "How It Works" },
    { id: "partners", label: "Partners" },
    { id: "impact", label: "Impact" },
    { id: "volunteer", label: "Volunteer" },
    { id: "contact", label: "Contact" }
  ];

  const cleanRole = normalizeRole(user?.role);

  return <nav className="bg-white text-slate-800 sticky top-0 z-50 border-b border-slate-200/80 shadow-xs" id="global-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {
    /* Logo & Brand */
  }
          <div className="flex items-center">
            <Link
              to="/"
              onClick={() => {
                if (location.pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="flex flex-col justify-center shrink-0"
              id="navbar-brand"
            >
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                  <Leaf className="h-4 w-4 text-emerald-600" strokeWidth={2.5} />
                </div>
                <span className="font-bold text-base tracking-tight text-slate-900 flex items-center font-sans">
                  FoodBridge
                </span>
                <span className="hidden lg:inline-block bg-emerald-500/10 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-500/20">
                  India Rescue Network
                </span>
              </div>
              <span className="text-[9px] text-slate-400 font-medium tracking-tight hidden sm:block mt-0.5 whitespace-nowrap">
                Connecting Surplus Food With Communities
              </span>
            </Link>

            {
    /* Public Links (Desktop) */
  }
            <div className="hidden md:flex ml-8 space-x-1">
              {navItems.map((item) => {
    const isActive = activeSection === item.id;
    if (item.id === "home") {
      return (
        <Link
          key={item.id}
          to="/"
          onClick={(e) => handleNavClick(e, item.id)}
          style={{
            ...isActive ? {
              backgroundColor: "#DCFCE7",
              color: "#166534",
              borderRadius: "12px",
              fontWeight: "600",
              transition: "all 250ms ease-in-out"
            } : {
              transition: "all 200ms ease-in-out"
            }
          }}
          className={`px-4 py-2 text-xs tracking-tight flex items-center gap-1.5 select-none cursor-pointer ${isActive ? "" : "font-semibold text-slate-600 hover:bg-[#F3F4F6] hover:text-[#111827] rounded-[12px]"}`}
          id={`nav-${item.id}`}
        >
          {item.label}
        </Link>
      );
    }
    return (
      <a
        key={item.id}
        href={`/#${item.id}`}
        onClick={(e) => handleNavClick(e, item.id)}
        style={{
          ...isActive ? {
            backgroundColor: "#DCFCE7",
            color: "#166534",
            borderRadius: "12px",
            fontWeight: "600",
            transition: "all 250ms ease-in-out"
          } : {
            transition: "all 200ms ease-in-out"
          }
        }}
        className={`px-4 py-2 text-xs tracking-tight flex items-center gap-1.5 select-none cursor-pointer ${isActive ? "" : "font-semibold text-slate-600 hover:bg-[#F3F4F6] hover:text-[#111827] rounded-[12px]"}`}
        id={`nav-${item.id}`}
      >
        {item.label}
      </a>
    );
  })}
              <Link
                to={cleanRole ? "/statistics" : "/login"}
                className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-[12px] border border-slate-200 bg-white transition-all cursor-pointer"
                id="nav-statistics"
              >
                Statistics
              </Link>
            </div>
          </div>

          {
    /* User Specific modules or login actions */
  }
          <div className="flex items-center space-x-4">
            {user ? <div className="flex items-center space-x-2.5 md:space-x-3.5">
                {
    /* Module portal links depends on user role */
  }
                {cleanRole === "DONOR" && <div className="flex items-center space-x-2">
                    <Link
    to="/donor"
    className="text-xs bg-[#F0FDF4] text-primary-dark hover:bg-primary/20 px-3.5 py-1.8 rounded-lg font-semibold flex items-center border border-primary/20 cursor-pointer shadow-3xs"
  >
                      <ShoppingBag className="w-3.5 h-3.5 mr-1" />
                      Donor Portal
                    </Link>
                    <Link
    to="/donor/add-donation"
    className="text-xs bg-primary hover:bg-primary-hover text-white px-3.5 py-1.8 rounded-lg font-semibold flex items-center cursor-pointer shadow-2xs"
  >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add Food
                    </Link>
                  </div>}

                {cleanRole === "NGO" && <Link
    to="/ngo"
    className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3.5 py-1.8 rounded-lg font-semibold flex items-center border border-indigo-200 cursor-pointer shadow-3xs"
  >
                    <CheckSquare className="w-3.5 h-3.5 mr-1" />
                    NGO Portal
                  </Link>}

                {cleanRole === "VOLUNTEER" && <Link
    to="/volunteer/dashboard"
    className="text-xs bg-amber-50 text-amber-700 hover:bg-amber-100 px-3.5 py-1.8 rounded-lg font-semibold flex items-center border border-amber-200 cursor-pointer shadow-3xs"
  >
                    <Users className="w-3.5 h-3.5 mr-1" />
                    Volunteer Portal
                  </Link>}

                {cleanRole === "ADMIN" && <Link
    to="/admin/dashboard"
    className="text-xs bg-rose-50 text-rose-700 hover:bg-rose-100 px-3.5 py-1.8 rounded-lg font-semibold flex items-center border border-rose-200 cursor-pointer shadow-3xs"
  >
                    <BarChart3 className="w-3.5 h-3.5 mr-1" />
                    Admin Panel
                  </Link>}

                {
    /* Logged in Badge */
  }
                <div className="hidden lg:flex flex-col items-end text-xs text-slate-500">
                  <span className="font-bold text-slate-800 flex items-center mr-1 font-sans">
                    <User className="w-3 h-3 mr-1 text-primary" />
                    {user.name}
                  </span>
                  <span className="text-[9px] text-[#475569] uppercase tracking-wider font-semibold font-mono bg-slate-100 px-1.5 py-0.2 rounded mt-0.5">
                    {user.role}
                  </span>
                </div>

                <button
    onClick={handleLogout}
    className="bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 p-2 rounded-lg transition-colors cursor-pointer"
    title="Logout from platform"
    id="nav-logout-btn"
  >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div> : <div className="flex items-center space-x-2">
                <Link
    to="/login"
    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
    id="nav-login"
  >
                  Log In
                </Link>
                <Link
    to="/register"
    className="px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-lg transition-all shadow-sm cursor-pointer"
    id="nav-register"
  >
                  Register
                </Link>
              </div>}

            {
    /* Hamburger menu for responsive / tablet / mobile support */
  }
            <button
    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
    className="flex md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors focus:outline-none cursor-pointer shrink-0"
    aria-label="Toggle navigation menu"
  >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {
    /* Mobile Drawer menu */
  }
      <AnimatePresence>
        {isMobileMenuOpen && <motion.div
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: "auto" }}
    exit={{ opacity: 0, height: 0 }}
    transition={{ duration: 0.2 }}
    className="md:hidden border-t border-slate-200 bg-white"
  >
            <div className="px-4 py-3 space-y-1.5">
              {navItems.map((item) => {
    const isActive = activeSection === item.id;
    if (item.id === "home") {
      return (
        <Link
          key={item.id}
          to="/"
          onClick={(e) => handleNavClick(e, item.id)}
          style={{
            ...isActive ? {
              backgroundColor: "#DCFCE7",
              color: "#166534",
              borderRadius: "12px",
              fontWeight: "600",
              transition: "all 250ms ease-in-out"
            } : {
              transition: "all 200ms ease-in-out"
            }
          }}
          className={`block w-full px-4 py-2.5 text-xs tracking-tight flex items-center gap-1.5 select-none cursor-pointer ${isActive ? "" : "font-semibold text-slate-600 hover:bg-[#F3F4F6] hover:text-[#111827] rounded-[12px]"}`}
          id={`nav-mobile-${item.id}`}
        >
          {item.label}
        </Link>
      );
    }
    return <a
      key={item.id}
      href={`/#${item.id}`}
      onClick={(e) => handleNavClick(e, item.id)}
      style={{
        ...isActive ? {
          backgroundColor: "#DCFCE7",
          color: "#166534",
          borderRadius: "12px",
          fontWeight: "600",
          transition: "all 250ms ease-in-out"
        } : {
          transition: "all 200ms ease-in-out"
        }
      }}
      className={`block w-full px-4 py-2.5 text-xs tracking-tight flex items-center gap-1.5 select-none cursor-pointer ${isActive ? "" : "font-semibold text-slate-600 hover:bg-[#F3F4F6] hover:text-[#111827] rounded-[12px]"}`}
    >
                    {item.label}
                  </a>;
  })}
              <Link
                to={cleanRole ? "/statistics" : "/login"}
                className="block w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-[12px] border border-slate-200 bg-white transition-all cursor-pointer"
                id="nav-mobile-statistics"
              >
                Statistics
              </Link>
            </div>
          </motion.div>}
      </AnimatePresence>
    </nav>;
}
