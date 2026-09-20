import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { motion, AnimatePresence } from "motion/react";
import {
  Leaf,
  Truck,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  Users,
  Heart,
  Utensils,
  MapPin,
  CheckCircle2,
  ChevronDown,
  Building,
  Star,
  Map,
  ChevronRight,
  Brain,
  Sparkles,
  Send,
  MessageSquareCode,
  Mail,
  Phone
} from "lucide-react";
export default function HomePage() {
  const [metrics, setMetrics] = useState(null);
  const [latestDonations, setLatestDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [selectedCityPin, setSelectedCityPin] = useState("Coimbatore");
  const [openFaq, setOpenFaq] = useState(0);
  const [liveFeedIndex, setLiveFeedIndex] = useState(0);
  useEffect(() => {
    Promise.all([
      api.metrics.getAnalytics().catch(() => null),
      api.donations.getAll().catch(() => [])
    ]).then(([analyticsData, donationsData]) => {
      if (analyticsData) setMetrics(analyticsData);
      setLatestDonations(Array.isArray(donationsData) ? donationsData.slice(0, 5) : []);
      setLoading(false);
    }).catch((err) => {
      console.error("Error loading home stats:", err);
      setLoading(false);
    });
  }, []);
  const liveFeedLogs = [
    { city: "Coimbatore", text: "150 meals of fresh buffet food logged at Royal Palace Hall.", status: "Donation Created", time: "Just now", badge: "bg-emerald-50 text-emerald-800 border-emerald-100" },
    { city: "Coimbatore", text: "Annapoorna Foundation claimed the Royal Palace surplus lot.", status: "NGO Approved", time: "2 mins ago", badge: "bg-indigo-50 text-indigo-800 border-indigo-100" },
    { city: "Tiruppur", text: "Volunteer driver Ramesh K. assigned to marriage hall route.", status: "Courier Dispatched", time: "5 mins ago", badge: "bg-amber-50 text-amber-800 border-amber-100" },
    { city: "Bangalore", text: "Volunteer loaded 120 warm meals in insulated safety containers.", status: "Food Picked Up", time: "11 mins ago", badge: "bg-purple-50 text-purple-800 border-purple-100" },
    { city: "Chennai", text: "250 warm servings distributed at Seva Shelter Depot.", status: "Delivery Confirmed", time: "18 mins ago", badge: "bg-emerald-50 text-emerald-800 border-emerald-100" },
    { city: "Madurai", text: "90 portions logged by Apex Caterers passed pH and freshness check.", status: "Safety Passed", time: "25 mins ago", badge: "bg-emerald-50 text-emerald-800 border-emerald-100" }
  ];
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveFeedIndex((prev) => (prev + 1) % liveFeedLogs.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const id = hash.replace("#", "");
      const el = document.getElementById(id);
      if (el) {
        const timeout = setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 300);
        return () => clearTimeout(timeout);
      }
    }
  }, []);
  const activeCities = [
    {
      name: "Coimbatore",
      x: "42%",
      y: "71%",
      activeMatches: 12,
      donorName: "Grand Garden Palace",
      ngoName: "Annapoorna Foundation",
      donorLoc: { x: "36%", y: "65%" },
      ngoLoc: { x: "48%", y: "78%" },
      status: "3 Active Pickups",
      donors: "Royal Banquet Hall, Residency Hotel",
      ngos: "No Food Waste, Annapoorna Trust"
    },
    {
      name: "Tiruppur",
      x: "49%",
      y: "67%",
      activeMatches: 8,
      donorName: "Sridevi Wedding Hall",
      ngoName: "Pasi Illa Tiruppur Shelter",
      donorLoc: { x: "44%", y: "59%" },
      ngoLoc: { x: "55%", y: "72%" },
      status: "In Transit",
      donors: "Classic Hall, Eashwar Catering",
      ngos: "Pasi Illa Depot, Lions Feed"
    },
    {
      name: "Erode",
      x: "56%",
      y: "59%",
      activeMatches: 6,
      donorName: "Apex Catering Hub",
      ngoName: "Helping Hearts Depot",
      donorLoc: { x: "51%", y: "52%" },
      ngoLoc: { x: "61%", y: "65%" },
      status: "Standby Dispatch",
      donors: "Apex Caterers, Erode Residency",
      ngos: "Helping Hearts, Karuna Team"
    },
    {
      name: "Chennai",
      x: "81%",
      y: "49%",
      activeMatches: 24,
      donorName: "Le Royal Banquet",
      ngoName: "Chennai Angels Shelter",
      donorLoc: { x: "74%", y: "41%" },
      ngoLoc: { x: "85%", y: "56%" },
      status: "High Demand Fleet",
      donors: "Le Royal Buffet, Meadows Resort",
      ngos: "Seva Food Bank, Chennai Angels"
    },
    {
      name: "Bangalore",
      x: "34%",
      y: "38%",
      activeMatches: 19,
      donorName: "Aloft Event Garden",
      ngoName: "Robin Hood Bangalore Depot",
      donorLoc: { x: "28%", y: "30%" },
      ngoLoc: { x: "39%", y: "45%" },
      status: "4 Deliveries Complete",
      donors: "Aloft Convention, Elite Caterers",
      ngos: "Robin Hood Army, Akshaya Patra"
    }
  ];
  const faqs = [
    {
      question: "How is the quality of the surplus meals verified?",
      answer: "Every food batch goes through an on-site check before collection. Kitchen managers record the packaging hour, verify preservation temperatures (hot food kept >60\xB0C, cold food <5\xB0C), and perform visual, scent, and pH checks to ensure the food is completely safe."
    },
    {
      question: "What types of venues can donate excess food?",
      answer: "We collect fresh surplus meals from marriage halls, hotels, restaurants, corporate caterers, and public events. We accept batch sizes ranging from 15 KG to large feast surpluses of over 500 KG."
    },
    {
      question: "How does the matching process connect donors with shelters?",
      answer: "Our dispatcher platform matches the pickup location with verified nearby NGOs and community kitchens. The system checks their real-time capacity and notifies the closest registered volunteers for immediate dispatch."
    },
    {
      question: "How do volunteers receive dispatch updates?",
      answer: "When an NGO accepts a nearby food surplus, local volunteers receive an instant notification with detailed navigation. Volunteers carry insulated storage boxes to preserve food quality during the short transit."
    }
  ];
  const timelineSteps = [
    { number: "01", role: "Donor", stage: "Surplus Food Logged", desc: "Venue coordinators log untouched excess meals (e.g. wedding feast) with quantity and allergen info." },
    { number: "02", role: "AI Prediction", stage: "Waste Prediction Engine", desc: "AI predicts potential leftover food values early, triggering optimal preparation adjustments." },
    { number: "03", role: "Food Safety", stage: "Hygienic Safety Stamp", desc: "Staff verifies temperature, packaging time, and freshness to stamp the batch as certified safe." },
    { number: "04", role: "NGO Recommend", stage: "Smart NGO Matching", desc: "Our platform matches and alerts verified local NGOs based on region and demand capacity." },
    { number: "05", role: "Volunteer Pickup", stage: "Insulated Transit Box", desc: "Nearby volunteer couriers accept the route notification and collect the food in safe containers." },
    { number: "06", role: "Food Distribution", stage: "Warm Meals Served", desc: "NGO depots accept, verify the digital safety seal, and distribute meals to shelter home beneficiaries." },
    { number: "07", role: "Impact Analytics", stage: "Carbon & Waste Savings", desc: "Real-time metrics log saved kilograms and CO2 avoidance on municipal dashboards." }
  ];
  const currentCityInfo = activeCities.find((c) => c.name === selectedCityPin) || activeCities[0];
  const coreFeatures = [
    {
      title: "User Authentication",
      desc: "Distinct secure portals for Donors, NGOs, and Volunteers with JWT auth and encrypted logs.",
      icon: <Users className="w-6 h-6 text-[#2563EB]" />,
      badge: "JWT Secured"
    },
    {
      title: "Food Donation",
      desc: "Caterers and wedding coordinators log excess meals in 30 seconds with clean categorical tagging.",
      icon: <Utensils className="w-6 h-6 text-[#22C55E]" />,
      badge: "Instant Log"
    },
    {
      title: "AI Waste Prediction",
      desc: "Predict overproduction spikes using historical banquet volumes, event sizes, and seasonal variations.",
      icon: <Brain className="w-6 h-6 text-[#F59E0B]" />,
      badge: "AI Powered"
    },
    {
      title: "Food Safety Stamp",
      desc: "Rigorous diagnostic logs ensuring temperature controls (>60\xB0C or <5\xB0C) are logged before dispatch.",
      icon: <ShieldCheck className="w-6 h-6 text-[#22C55E]" />,
      badge: "ISO Compliant"
    },
    {
      title: "Smart NGO Recommend",
      desc: "Algorithms match donor proximity with verified NGO storage capacity and immediate local demand.",
      icon: <Building className="w-6 h-6 text-[#2563EB]" />,
      badge: "Smart Match"
    },
    {
      title: "Volunteer Transit",
      desc: "Automated routing and SMS dispatch updates for nearby active rescue drivers and couriers.",
      icon: <Truck className="w-6 h-6 text-[#F59E0B]" />,
      badge: "Optimized Routes"
    },
    {
      title: "Donation Tracking",
      desc: "Watch food movement from banquet kitchen pickup to municipal shelter distribution on live dashboards.",
      icon: <Map className="w-6 h-6 text-[#2563EB]" />,
      badge: "Live Mapping"
    },
    {
      title: "Analytics Dashboard",
      desc: "Full overview of carbon emissions avoided, total metric tons saved, and localized community impact.",
      icon: <TrendingUp className="w-6 h-6 text-[#22C55E]" />,
      badge: "Data Focused"
    },
    {
      title: "AI Chat Assistant",
      desc: "A floating AI helper answering questions about food handling laws, safety standards, and matching protocols.",
      icon: <Sparkles className="w-6 h-6 text-[#F59E0B]" />,
      badge: "Natural Language"
    }
  ];
  return <div className="bg-[#F8FAFC] text-[#111827] min-h-screen font-sans antialiased selection:bg-emerald-100 selection:text-emerald-950">
      
      {
    /* HERO SECTION - Sophisticated, High-Contrast Light Display */
  }
      <section className="relative pt-16 pb-24 lg:pt-24 lg:pb-32 bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#F1F5F9] text-[#111827] overflow-hidden border-b border-slate-200" id="home">
        {
    /* Background Gradients */
  }
        <div className="absolute inset-0 bg-[radial-gradient(#E2E8F0_1px,transparent_1px)] [background-size:24px_24px] opacity-75 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {
    /* Hero Left Content */
  }
            <div className="lg:col-span-7 space-y-6">
              <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    className="inline-flex items-center gap-1.5 bg-[#22C55E]/10 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase font-display"
  >
                <Leaf className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>AI-Powered Food Waste & Redistribution Hub</span>
              </motion.div>
              
              <motion.h1
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.1 }}
    className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight font-display text-[#111827]"
  >
                Reducing Food Waste <br />
                <span className="text-[#22C55E]">Through Artificial Intelligence.</span>
              </motion.h1>
              
              <motion.p
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.2 }}
    className="text-[#6B7280] text-base sm:text-lg max-w-2xl leading-relaxed font-normal"
  >
                Connecting Restaurants, Hostels, Canteens and Event Organizers with NGOs to save food and feed communities.
              </motion.p>

              <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.3 }}
    className="flex flex-wrap gap-4 pt-2"
  >
                <Link
    to="/login"
    className="bg-[#22C55E] hover:bg-[#16A34A] text-white font-bold text-xs uppercase tracking-wider px-7 py-4 rounded-xl transition-all shadow-md flex items-center gap-2.5 cursor-pointer"
  >
                  <Utensils className="w-4 h-4 stroke-[2.5]" />
                  <span>Donate Food</span>
                </Link>
                <Link
    to="/register"
    className="bg-[#FFFFFF] hover:bg-slate-50 text-slate-800 font-bold text-xs uppercase tracking-wider px-6 py-4 rounded-xl transition-all border border-[#E5E7EB] flex items-center gap-2 cursor-pointer shadow-sm"
  >
                  <span>Explore NGOs & Join</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>

              {
    /* Ticker Section - Dynamic Visual Ticker */
  }
              <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.8, delay: 0.4 }}
    className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 max-w-xl mt-6 flex items-center gap-4.5 shadow-sm"
  >
                <div className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22C55E]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono tracking-widest font-bold text-[#6B7280] uppercase">LIVE REDISTRIBUTION FEED</span>
                    <span className="text-[9px] bg-[#22C55E]/10 text-[#16A34A] px-2 py-0.5 rounded-md font-mono font-bold">ACTIVE CORRIDOR</span>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
    key={liveFeedIndex}
    initial={{ opacity: 0, y: 5 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -5 }}
    transition={{ duration: 0.3 }}
    className="text-xs text-[#111827] mt-1 font-semibold truncate flex items-center gap-2"
  >
                      <span className={`text-[9px] font-mono font-black px-1.5 py-0.5 rounded border uppercase shrink-0 ${liveFeedLogs[liveFeedIndex].badge}`}>
                        {liveFeedLogs[liveFeedIndex].status}
                      </span>
                      <span className="truncate text-slate-700">{liveFeedLogs[liveFeedIndex].text}</span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            {
    /* Hero Right Visual Column */
  }
            <div className="lg:col-span-5 relative">
              <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.7 }}
    className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-lg"
  >
                {
    /* Header mimicking clean engineering */
  }
                <div className="px-5 py-3.5 bg-slate-50 flex justify-between items-center border-b border-[#E5E7EB]">
                  <div className="flex items-center space-x-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] animate-pulse" />
                    <span className="text-[10px] font-mono tracking-wider text-[#6B7280] font-extrabold uppercase">Live Dispatch Progress</span>
                  </div>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-black">AI VERIFIED</span>
                </div>

                <div className="relative h-72 w-full overflow-hidden bg-slate-100">
                  <img
    src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80"
    alt="Volunteers sorting and distributing fresh meals in community kitchen"
    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700"
    referrerPolicy="no-referrer"
  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-100/90 via-transparent to-transparent" />
                  
                  {
    /* Floating Overlay Info */
  }
                  <div className="absolute bottom-4 left-4 right-4 bg-[#FFFFFF]/95 border border-[#E5E7EB] p-4 rounded-xl flex items-center gap-3.5 backdrop-blur-md shadow-md">
                    <div className="w-10 h-10 rounded-full bg-[#22C55E]/10 flex items-center justify-center border border-[#22C55E]/20 shrink-0">
                      <Truck className="w-5 h-5 text-[#22C55E]" />
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-bold text-[#111827]">Active Rescue Cycle #FB-2026</p>
                      <p className="text-[#6B7280] text-[10px] truncate mt-0.5">Assigned to: Royal Palace Banquet to Coimbatore Shelter</p>
                    </div>
                    <span className="text-[10px] font-mono font-black text-[#F59E0B] uppercase tracking-wider shrink-0 bg-[#F59E0B]/10 px-2 py-1 rounded">
                      In Transit
                    </span>
                  </div>
                </div>

                {
    /* Micro-Impact Status Footer inside Hero */
  }
                <div className="p-5 bg-[#FFFFFF] border-t border-[#E5E7EB] grid grid-cols-3 gap-2.5 text-center">
                  <div>
                    <span className="text-[9px] text-[#6B7280] font-bold uppercase block tracking-wider">Confidence</span>
                    <span className="text-sm font-black text-emerald-600 font-mono">98.4%</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-[#6B7280] font-bold uppercase block tracking-wider">Risk Level</span>
                    <span className="text-sm font-black text-[#F59E0B] font-mono">Minimal</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-[#6B7280] font-bold uppercase block tracking-wider">Transit Target</span>
                    <span className="text-sm font-black text-blue-600 font-mono">&lt;25 mins</span>
                  </div>
                </div>
              </motion.div>
            </div>

          </div>
        </div>
      </section>

      {
    /* DYNAMIC IMPACT COUNTERS SECTION */
  }
      <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10" id="impact">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          <motion.div
    whileHover={{ y: -4 }}
    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm text-center md:text-left flex flex-col justify-between"
  >
            <div>
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Meals Served</span>
              <span className="block text-3xl font-black text-[#22C55E] mt-1.5 font-display tracking-tight">
                {metrics?.totalMealsServed ? metrics.totalMealsServed.toLocaleString() : "14,830+"}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block border-t border-slate-100 pt-2 font-medium">To municipal shelter homes</span>
          </motion.div>

          <motion.div
    whileHover={{ y: -4 }}
    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm text-center md:text-left flex flex-col justify-between"
  >
            <div>
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Waste Prevented</span>
              <span className="block text-3xl font-black text-[#F59E0B] mt-1.5 font-display tracking-tight">
                {metrics?.totalFoodSavedKg ? `${metrics.totalFoodSavedKg.toLocaleString()} KG` : "5,930 KG"}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block border-t border-slate-100 pt-2 font-medium">Saved from landfills</span>
          </motion.div>

          <motion.div
    whileHover={{ y: -4 }}
    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm text-center md:text-left flex flex-col justify-between"
  >
            <div>
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Registered NGOs</span>
              <span className="block text-3xl font-black text-[#2563EB] mt-1.5 font-display tracking-tight">
                48 Partners
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block border-t border-slate-100 pt-2 font-medium">Verified soup kitchens</span>
          </motion.div>

          <motion.div
    whileHover={{ y: -4 }}
    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm text-center md:text-left flex flex-col justify-between"
  >
            <div>
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Active Volunteers</span>
              <span className="block text-3xl font-black text-[#22C55E] mt-1.5 font-display tracking-tight">
                112 Couriers
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block border-t border-slate-100 pt-2 font-medium">On-demand transport</span>
          </motion.div>

          <motion.div
    whileHover={{ y: -4 }}
    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm text-center md:text-left flex flex-col justify-between col-span-2 md:col-span-1"
  >
            <div>
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Beneficiaries</span>
              <span className="block text-3xl font-black text-slate-900 mt-1.5 font-display tracking-tight">
                18,400+
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block border-t border-slate-100 pt-2 font-medium">Served with zero waste</span>
          </motion.div>

        </div>
      </section>

      {
    /* ABOUT SECTION - Mission & Impact Pillars */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28" id="about">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          
          {
    /* About Left Visual Banner */
  }
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-150">
              <img
    src="https://images.unsplash.com/photo-1548345680-f5475ea5df84?auto=format&fit=crop&w=800&q=80"
    alt="Donation distribution and social helpers packing organic food boxes"
    className="w-full h-[460px] object-cover"
    referrerPolicy="no-referrer"
  />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 to-transparent" />
              
              <div className="absolute bottom-6 left-6 right-6 text-white space-y-1.5">
                <div className="flex items-center gap-1.5 bg-[#22C55E] px-2.5 py-1 rounded text-[10px] font-black tracking-widest uppercase w-max">
                  <Star className="w-3.5 h-3.5 fill-current text-white" />
                  <span>National Social Impact</span>
                </div>
                <h3 className="font-bold text-lg font-display">Feeding Communities, Reducing Carbon Footprint</h3>
                <p className="text-slate-200 text-xs">A digitized, highly coordinated logistical corridor designed for Smart India Hackathon.</p>
              </div>
            </div>
          </div>

          {
    /* About Right Informative Content */
  }
          <div className="lg:col-span-7 space-y-7 pl-0 lg:pl-4">
            <div className="space-y-2">
              <span className="text-xs bg-emerald-100/70 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1 rounded-full font-extrabold uppercase tracking-wider font-display">
                About FoodBridge AI
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
                Our Mission, Vision &amp; Objectives
              </h2>
              <p className="text-slate-500 text-sm leading-relaxed">
                FoodBridge AI represents a modern approach to managing surplus nourishment by replacing fragmented calling chains with a highly responsive, automated matching grid.
              </p>
            </div>

            {
    /* Impact Pillars Grid */
  }
            <div className="grid sm:grid-cols-2 gap-5 text-sm">
              <div className="p-5.5 bg-white border border-slate-150 rounded-2xl space-y-2 hover:shadow-sm transition-all">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#16A34A] border border-emerald-100 flex items-center justify-center font-bold">
                  🎯
                </div>
                <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Our Core Mission</h4>
                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                  To eliminate edible food waste from commercial halls, hotels, and public caterers by channeling surplus directly to certified community depots in under 45 minutes.
                </p>
              </div>

              <div className="p-5.5 bg-white border border-slate-150 rounded-2xl space-y-2 hover:shadow-sm transition-all">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center font-bold">
                  👁️
                </div>
                <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Social Impact Vision</h4>
                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                  Establish a zero-hunger, zero-waste logistics grid in municipal zones, minimizing methane production in landfill deposits and saving organic materials.
                </p>
              </div>

              <div className="p-5.5 bg-white border border-slate-150 rounded-2xl space-y-2 hover:shadow-sm transition-all">
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F59E0B] border border-orange-100 flex items-center justify-center font-bold">
                  👁️
                </div>
                <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Tactical Objectives</h4>
                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                  Empower venue management teams with real-time logging, automate matches with government-verified NGOs, and guide volunteers on localized transport paths.
                </p>
              </div>

              <div className="p-5.5 bg-white border border-slate-150 rounded-2xl space-y-2 hover:shadow-sm transition-all">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#16A34A] border border-emerald-100 flex items-center justify-center font-bold">
                  📊
                </div>
                <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">Predictive AI Modules</h4>
                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                  Utilize artificial intelligence to forecast peak food waste cycles, giving food operators the data necessary to adjust preparations before they cook.
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {
    /* HOW IT WORKS - Visual Timeline */
  }
      <section className="bg-white border-y border-slate-200 py-20 lg:py-24" id="how-it-works">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-16">
            <span className="text-xs bg-emerald-100 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
              System Pipeline
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
              How the Redistribution Flow Works
            </h2>
            <p className="text-slate-500 text-sm">
              From initial donor overproduction logging to verified delivery at localized soup depots.
            </p>
          </div>

          {
    /* Timeline Grid layout */
  }
          <div className="grid lg:grid-cols-7 md:grid-cols-4 sm:grid-cols-2 gap-4">
            {timelineSteps.map((step, idx) => <button
    key={step.number}
    onClick={() => setActiveStep(idx)}
    className={`text-left p-5 rounded-2xl border transition-all text-xs cursor-pointer flex flex-col justify-between h-56 ${activeStep === idx ? "bg-[#22C55E]/10 border-[#22C55E] shadow-sm transform -translate-y-1" : "bg-white border-[#E5E7EB] hover:bg-slate-50 text-slate-700"}`}
  >
                <div className="flex justify-between items-center w-full">
                  <span className={`text-[10px] font-mono font-black w-6 h-6 rounded-md flex items-center justify-center ${activeStep === idx ? "bg-[#22C55E] text-white" : "bg-slate-100 text-slate-500"}`}>
                    {step.number}
                  </span>
                  <span className="text-[8px] font-mono uppercase tracking-wider font-extrabold text-slate-400">
                    {step.role}
                  </span>
                </div>
                <div className="mt-6 space-y-1.5">
                  <h4 className="font-extrabold text-[#0F172A] leading-tight text-xs uppercase tracking-wide">{step.stage}</h4>
                  <p className="text-[10.5px] text-slate-500 mt-1 line-clamp-3 leading-relaxed">{step.desc}</p>
                </div>
              </button>)}
          </div>

          {
    /* Interactive Step Callout Description Box */
  }
          <motion.div
    layout
    className="bg-[#F8FAFC] border border-[#E5E7EB] p-6.5 rounded-2xl mt-8 flex flex-col md:flex-row gap-5.5 items-center justify-between"
  >
            <div className="flex gap-4.5 items-start">
              <div className="p-3.5 bg-white text-[#22C55E] rounded-xl border border-[#E5E7EB] shadow-xs shrink-0">
                <ShieldCheck className="w-5.5 h-5.5 text-[#22C55E]" />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest">Selected Step Analysis</span>
                <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                  Step {timelineSteps[activeStep].number}: {timelineSteps[activeStep].stage}
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                  {timelineSteps[activeStep].desc} Our system mandates full certification checkmarks at this point to preserve hygiene, track dispatch logs, and auto-report savings metrics to carbon accounting services.
                </p>
              </div>
            </div>
            <Link
    to="/login"
    className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs uppercase tracking-wider px-5.5 py-3.5 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0"
  >
              Access Dashboard
            </Link>
          </motion.div>

        </div>
      </section>

      {
    /* CORE FEATURES SECTION - Premium Cards Grid */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28" id="features">
        <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-16">
          <span className="text-xs bg-blue-100 text-[#1565C0] border border-blue-200 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
            Integrated Ecosystem
          </span>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
            Premium Platform Modules
          </h2>
          <p className="text-slate-500 text-sm">
            Everything needed to establish a complete, responsive network for food security.
          </p>
        </div>

        {
    /* Feature Grid */
  }
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coreFeatures.map((feature, idx) => <motion.div
    whileHover={{ y: -5 }}
    key={idx}
    className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-all relative"
  >
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                    {feature.icon}
                  </div>
                  <span className="text-[9px] font-mono tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                    {feature.badge}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide">{feature.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-50 flex items-center text-[11px] font-extrabold text-[#1565C0] uppercase tracking-wider hover:text-[#0D47A1] transition-all">
                <span>Configure Portal</span>
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </motion.div>)}
        </div>
      </section>

      {
    /* HIGHER-FIDELITY INTERACTIVE SOUTH INDIA ROADWAYS SCHEMATIC */
  }
      <section className="bg-[#FFFFFF] border-y border-slate-200 text-slate-900 py-20 overflow-hidden" id="partners">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {
    /* Map explanation */
  }
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-1.5 bg-[#22C55E]/10 text-[#16A34A] border border-[#22C55E]/20 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider font-display">
                <Map className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Active Network Transport Corridors</span>
              </div>
              
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight font-display">
                Live Regional Ground Corridors
              </h2>
              
              <p className="text-[#6B7280] text-xs sm:text-sm leading-relaxed">
                Click on any city node below to track connections from wedding hall sources to local accredited NGO kitchens and municipal distribution shelters.
              </p>

              {
    /* City selector navigation */
  }
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                {activeCities.map((city) => <button
    key={city.name}
    onClick={() => setSelectedCityPin(city.name)}
    className={`px-3.5 py-2.5 rounded-xl text-left transition-all border text-xs cursor-pointer ${selectedCityPin === city.name ? "bg-[#22C55E] border-[#22C55E] text-white font-extrabold shadow-sm" : "bg-white border-[#E5E7EB] text-slate-600 hover:text-slate-900 hover:bg-slate-50"}`}
  >
                    <span className="block truncate font-bold">{city.name}</span>
                    <span className={`text-[9px] font-mono block ${selectedCityPin === city.name ? "text-emerald-100" : "text-[#16A34A]"}`}>
                      {city.activeMatches} Hubs
                    </span>
                  </button>)}
              </div>

              {
    /* Details for active select node */
  }
              <div className="p-5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-2xl space-y-4 text-xs shadow-sm">
                <div className="flex justify-between items-center border-b border-[#E5E7EB] pb-2.5">
                  <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">{currentCityInfo.name} DISTRICT ROUTING</span>
                  <span className="text-[9px] font-mono text-slate-650 bg-white px-2 py-0.5 rounded border border-[#E5E7EB]">{currentCityInfo.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-[11px]">
                  <div>
                    <span className="text-[9px] text-slate-550 uppercase block tracking-wider font-bold">Active Donors</span>
                    <p className="text-slate-800 mt-1.5 font-bold flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-amber-500 inline shrink-0" /> {currentCityInfo.donors}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-550 uppercase block tracking-wider font-bold">Accredited Shelters</span>
                    <p className="text-slate-800 mt-1.5 font-bold flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-blue-550 inline shrink-0" /> {currentCityInfo.ngos}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {
    /* Simulated Vector Map Area */
  }
            <div className="lg:col-span-7">
              <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5.5 relative h-[450px] flex flex-col justify-between overflow-hidden shadow-md">
                <div className="flex justify-between items-center border-b border-[#E5E7EB] pb-3">
                  <div>
                    <span className="text-[9px] font-bold text-[#6B7280] font-mono uppercase tracking-widest block">GROUND DISPATCH SCHEMATIC</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">Real-time rescue corridors, donor checkpoints, and food bank depots.</p>
                  </div>
                  {
    /* Legend keys overlay */
  }
                  <div className="flex gap-2 text-[8px] font-mono font-bold uppercase bg-slate-50 p-2 rounded-lg border border-[#E5E7EB]">
                    <span className="flex items-center gap-1 text-amber-550">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Donor
                    </span>
                    <span className="flex items-center gap-1 text-blue-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> NGO
                    </span>
                    <span className="flex items-center gap-1 text-[#22C55E]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-ping" /> Courier
                    </span>
                  </div>
                </div>

                {
    /* SVG Visual Map Panel */
  }
                <div className="w-full h-72 bg-slate-50 rounded-xl relative border border-[#E5E7EB] flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

                  {
    /* Draw simulated visual routes for Southern Corridor */
  }
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" fill="none">
                    <path d="M 120,80 Q 220,130 310,210 T 420,290" stroke="#CBD5E1" strokeWidth="2" strokeDasharray="4 4" />
                    <path d="M 40,220 Q 150,210 280,240 T 490,320" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                    <path
    d={`M 150,90 Q 240,160 ${currentCityInfo.name === "Chennai" ? "280,210" : "320,180"} T 410,250`}
    stroke="#22C55E"
    strokeWidth="2.5"
    strokeDasharray="6 6"
    className="animate-pulse stroke-[#22C55E]"
  />
                  </svg>

                  {
    /* Render simulated city centers as key nodes */
  }
                  {activeCities.map((city) => {
    const isSelected = selectedCityPin === city.name;
    return <button
      key={city.name}
      onClick={() => setSelectedCityPin(city.name)}
      className="absolute group z-10 focus:outline-none cursor-pointer transform -translate-x-1/2 -translate-y-1/2"
      style={{ left: city.x, top: city.y }}
    >
                        <span className="relative flex h-5 w-5 items-center justify-center">
                          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${isSelected ? "bg-emerald-300" : "bg-[#22C55E]/10"}`} />
                          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 shadow border ${isSelected ? "bg-[#22C55E] border-white" : "bg-slate-450 border-slate-350"}`} />
                        </span>
                        
                        <span className={`absolute left-5.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded text-[9px] uppercase tracking-wider pointer-events-none font-bold transition-all ${isSelected ? "bg-[#22C55E] text-white font-black shadow-sm border border-white" : "bg-white border border-[#E5E7EB] text-slate-600 group-hover:text-slate-900"}`}>
                          {city.name}
                        </span>
                      </button>;
  })}

                  {
    /* High fidelity node overlay components for selected city */
  }
                  {currentCityInfo && <>
                      {
    /* Donor Pin */
  }
                      <div
    className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all p-1.5 bg-white rounded-lg border border-amber-400 flex items-center gap-1.5 shadow-sm"
    style={{ left: currentCityInfo.donorLoc.x, top: currentCityInfo.donorLoc.y }}
  >
                        <Building className="w-3 h-3 text-amber-500" />
                        <span className="text-[8px] font-bold text-slate-800 uppercase truncate max-w-[80px]">{currentCityInfo.donorName}</span>
                      </div>

                      {
    /* NGO Shelter Pin */
  }
                      <div
    className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all p-1.5 bg-white rounded-lg border border-blue-400 flex items-center gap-1.5 shadow-sm"
    style={{ left: currentCityInfo.ngoLoc.x, top: currentCityInfo.ngoLoc.y }}
  >
                        <Heart className="w-3 h-3 text-blue-500" />
                        <span className="text-[8px] font-bold text-slate-800 uppercase truncate max-w-[80px]">{currentCityInfo.ngoName}</span>
                      </div>

                      {
    /* Logistics corridor line from donor to NGO */
  }
                      <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <path
  d={`M ${currentCityInfo.donorLoc.x} ${currentCityInfo.donorLoc.y} Q 50 50 ${currentCityInfo.ngoLoc.x} ${currentCityInfo.ngoLoc.y}`}
  fill="none"
  stroke="#F59E0B"
  strokeWidth="1.5"
  strokeDasharray="3 3"
/>
                      </svg>
                    </>}

                  <span className="absolute text-[8px] font-mono text-emerald-700 right-3 bottom-3 border border-[#22C55E]/25 rounded px-2.5 bg-white py-1">
                    🟢 {currentCityInfo.name} Live Gateway Active
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-500 text-[10px] font-mono pt-3 border-t border-[#E5E7EB]">
                  <span>SCALE: Municipal District 1:4,000,000</span>
                  <span className="text-[#22C55E] flex items-center gap-1 font-bold">
                    <Truck className="w-3.5 h-3.5 text-[#22C55E] animate-bounce" /> AUTO-RESOLVED DISPATCH CHANNELS
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {
    /* VOLUNTEER SECTION */
  }
      <section className="bg-slate-50 border-b border-slate-200 py-20 lg:py-28" id="volunteer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-16">
            <span className="text-xs bg-emerald-100 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
              Join the Movement
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
              Empower Communities as a Rescue Volunteer
            </h2>
            <p className="text-slate-500 text-sm">
              Your time and care can protect valuable surplus food and bring immediate relief to municipal shelter beneficiaries.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {
    /* Left: Benefits & Call to Action */
  }
            <div className="lg:col-span-6 space-y-6">
              <h3 className="text-xl font-bold text-slate-900 font-display">
                Why Volunteer with FoodBridge?
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                As a verified member of our rescue network, you'll receive proximity-based notifications to pick up certified safe surplus food from local venues and deliver it directly to nearby community kitchens.
              </p>

              {
    /* Volunteer Benefits */
  }
              <div className="space-y-4 pt-2">
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Flexible Schedule</h4>
                    <p className="text-slate-500 text-xs mt-1">Accept dispatches whenever you're free. Perfect for students and working professionals.</p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Real-Time Impact Tracking</h4>
                    <p className="text-slate-500 text-xs mt-1">See your direct contribution in kilograms of food saved and carbon emissions prevented on your personal dashboard.</p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Official Certification</h4>
                    <p className="text-slate-500 text-xs mt-1">Earn accredited social service hours and recommendations from leading government-verified NGOs.</p>
                  </div>
                </div>
              </div>

              {
    /* Volunteer Registration Button */
  }
              <div className="pt-4">
                <Link
    to="/register?role=VOLUNTEER"
    className="inline-flex items-center gap-2.5 bg-[#22C55E] hover:bg-[#16A34A] text-white font-black text-xs uppercase tracking-wider px-7 py-4 rounded-xl transition-all shadow-md cursor-pointer"
  >
                  <Users className="w-4 h-4" />
                  <span>Register as a Volunteer</span>
                </Link>
              </div>
            </div>

            {
    /* Right: Workflow Illustration & Micro success card */
  }
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6.5 space-y-6 shadow-sm">
                <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest pb-3 border-b border-slate-100">
                  Volunteer Dispatch Workflow
                </h4>

                <div className="space-y-4">
                  <div className="flex gap-3.5 items-center relative">
                    <div className="w-8 h-8 rounded-full bg-[#22C55E]/10 text-[#16A34A] flex items-center justify-center font-bold text-xs shrink-0 font-mono border border-emerald-200/50">
                      1
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Profile Setup</h5>
                      <p className="text-slate-500 text-[11px]">Sign up and verify your details to activate your proximity search.</p>
                    </div>
                  </div>

                  <div className="flex gap-3.5 items-center">
                    <div className="w-8 h-8 rounded-full bg-[#22C55E]/10 text-[#16A34A] flex items-center justify-center font-bold text-xs shrink-0 font-mono border border-emerald-200/50">
                      2
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Proximity Alert</h5>
                      <p className="text-slate-500 text-[11px]">Receive push notification/SMS when an NGO accepts surplus food nearby.</p>
                    </div>
                  </div>

                  <div className="flex gap-3.5 items-center">
                    <div className="w-8 h-8 rounded-full bg-[#22C55E]/10 text-[#16A34A] flex items-center justify-center font-bold text-xs shrink-0 font-mono border border-emerald-200/50">
                      3
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Secure Transit</h5>
                      <p className="text-slate-500 text-[11px]">Collect food in insulated boxes and scan the batch verification QR code.</p>
                    </div>
                  </div>

                  <div className="flex gap-3.5 items-center">
                    <div className="w-8 h-8 rounded-full bg-[#22C55E]/10 text-[#16A34A] flex items-center justify-center font-bold text-xs shrink-0 font-mono border border-emerald-200/50">
                      4
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Warm Distribution</h5>
                      <p className="text-slate-500 text-[11px]">Deliver meal lots to community shelters and watch carbon savings post live.</p>
                    </div>
                  </div>
                </div>
              </div>

              {
    /* Success Story Spotlight */
  }
              <div className="bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100 rounded-3xl p-6 flex gap-4 items-center">
                <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-white shadow-sm">
                  <img
    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
    alt="Volunteer success story portrait"
    className="w-full h-full object-cover"
    referrerPolicy="no-referrer"
  />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-slate-800">"Redistributing 50+ fresh meals after local banquets is incredibly simple. The app routes are perfect and the look of gratitude on children's faces is unmatched."</p>
                  <p className="text-emerald-700 font-extrabold mt-1 font-mono uppercase text-[9px]">— Priyal Sharma, Bangalore Chapter</p>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {
    /* TESTIMONIALS SECTION - Elegant Success Stories */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24" id="testimonials">
        <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-16">
          <span className="text-xs bg-orange-100 text-[#F59E0B] border border-orange-200 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
            Human Success Stories
          </span>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
            On-The-Ground Experiences
          </h2>
          <p className="text-slate-500 text-sm">
            Read validated feedback from hotel operators, verified shelter directors, and student couriers.
          </p>
        </div>

        {
    /* Testimonials Grid */
  }
        <div className="grid md:grid-cols-3 gap-6">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6.5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-all">
            <div className="space-y-4">
              <div className="flex text-amber-500 space-x-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 italic leading-relaxed font-normal">
                "We had 120 KG of premium wedding feast leftovers. Rather than discarding it as biological waste, we signed our safety checklist and local courier Rajesh transported the meals to two municipal shelters under 30 minutes."
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 mt-5 border-t border-slate-100">
              <div className="w-9 h-9 rounded-full bg-[#22C55E]/10 flex items-center justify-center font-bold text-xs text-[#16A34A]">SC</div>
              <div>
                <h4 className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wide">Saurabh Caterers</h4>
                <p className="text-[10px] text-slate-450">Tamil Nadu Wedding Planners</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6.5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-all">
            <div className="space-y-4">
              <div className="flex text-amber-500 space-x-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 italic leading-relaxed font-normal">
                "Finding fresh, quality proteins and carbohydrates daily for our elderly home was a logistical struggle. Now, FoodBridge coordinates safe deliveries with exact temperature stamps. It is completely safe and fully verified."
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 mt-5 border-t border-slate-100">
              <div className="w-9 h-9 rounded-full bg-[#2563EB]/10 flex items-center justify-center font-bold text-xs text-[#2563EB]">AH</div>
              <div>
                <h4 className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wide">Anbagam Home Depot</h4>
                <p className="text-[10px] text-slate-450">Verified NGO Partner, Chennai</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6.5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-all">
            <div className="space-y-4">
              <div className="flex text-amber-500 space-x-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 italic leading-relaxed font-normal">
                "As a college student, I wanted to contribute on weekends. The FoodBridge dispatch alert sends me localized pickup notifications with detailed route guidelines. Delivering hot food to children's shelters is incredibly rewarding."
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 mt-5 border-t border-slate-100">
              <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center font-bold text-xs text-[#F59E0B]">VK</div>
              <div>
                <h4 className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wide">Vignesh Karthik</h4>
                <p className="text-[10px] text-slate-450">Active Student Courier, Coimbatore</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {
    /* CALL TO ACTION - Save Food & Feed Communities */
  }
      <section className="bg-gradient-to-r from-emerald-50/40 via-[#F8FAFC] to-blue-50/40 text-[#111827] py-16 lg:py-24 relative overflow-hidden border-t border-[#E5E7EB]">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-[#22C55E]/10 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider font-display">
            <Heart className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Join the Campaign to Eliminate Waste</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight font-display">
            Let's Bridge the Gap Today
          </h2>
          
          <p className="text-slate-500 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Whether you run a hotel banquet, lead an accredited shelter, or want to volunteer with a bicycle or vehicle, your registration protects organic food and feeds communities.
          </p>

          <div className="flex flex-wrap justify-center gap-4 pt-3">
            <Link
    to="/register?role=DONOR"
    className="bg-[#22C55E] hover:bg-[#16A34A] text-white font-black text-xs uppercase tracking-wider px-7 py-4 rounded-xl transition-all shadow-sm hover:shadow-md cursor-pointer"
  >
              Sign Up As Donor
            </Link>
            <Link
    to="/register?role=VOLUNTEER"
    className="bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs uppercase tracking-wider px-6 py-4 rounded-xl transition-all border border-[#E5E7EB] shadow-xs cursor-pointer"
  >
              Become a Volunteer
            </Link>
          </div>
        </div>
      </section>

      {
    /* CONTACT SECTION */
  }
      <section className="bg-white border-b border-slate-200 py-20 lg:py-28" id="contact">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-16">
            <span className="text-xs bg-blue-100 text-blue-700 border border-blue-200 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
              Get In Touch
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-display">
              Contact Our Working Group
            </h2>
            <p className="text-slate-500 text-sm">
              Reach out with any integration questions, partnership inquiries, or platform feedback.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-12 items-start">
            
            {
    /* Left: Contact Info & Map */
  }
            <div className="lg:col-span-5 space-y-8">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
                <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-widest pb-3 border-b border-slate-200/60">
                  Direct Channels
                </h3>

                <div className="space-y-4.5 text-xs text-slate-650">
                  <div className="flex gap-3.5 items-start">
                    <Mail className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-slate-800 block text-[10px] uppercase tracking-wider">Project Support</span>
                      <span className="block font-medium mt-0.5 select-all font-mono">support@foodbridge.ai</span>
                    </div>
                  </div>

                  <div className="flex gap-3.5 items-start">
                    <Phone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-slate-800 block text-[10px] uppercase tracking-wider">Rescue Helpdesk</span>
                      <span className="block font-medium mt-0.5 font-mono">+91 902-180-4210</span>
                    </div>
                  </div>

                  <div className="flex gap-3.5 items-start">
                    <MapPin className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-slate-800 block text-[10px] uppercase tracking-wider">Office Address</span>
                      <p className="block font-medium mt-0.5 leading-relaxed">
                        SIH Evaluation Unit, Block 4, Tech Park, Sector 62, New Delhi, 110001, India
                      </p>
                    </div>
                  </div>
                </div>

                {
    /* Social Media Links */
  }
                <div className="pt-4 border-t border-slate-200/60">
                  <span className="font-extrabold text-slate-500 block text-[9px] uppercase tracking-widest mb-3">Connect With Us</span>
                  <div className="flex gap-3">
                    <a href="https://twitter.com/foodbridge" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 hover:text-slate-900 transition-colors text-slate-500 font-bold text-xs cursor-pointer">
                      𝕏
                    </a>
                    <a href="https://linkedin.com/company/foodbridge" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 hover:text-slate-900 transition-colors text-slate-500 font-bold text-xs cursor-pointer">
                      in
                    </a>
                    <a href="https://github.com/foodbridge" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 hover:text-slate-900 transition-colors text-slate-500 font-bold text-xs cursor-pointer">
                      git
                    </a>
                  </div>
                </div>
              </div>

              {
    /* High Fidelity Mock Google Map Component */
  }
              <div className="bg-white border border-slate-200 rounded-3xl p-4.5 space-y-3.5 shadow-sm">
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                  <span className="font-bold text-slate-500 uppercase tracking-widest">MAP PREVIEW</span>
                  <span className="text-emerald-600 font-extrabold font-mono">GPS: 28.6276° N, 77.3725° E</span>
                </div>
                
                {
    /* Visual grid simulating maps */
  }
                <div className="h-44 w-full bg-[#E5F2E9] rounded-2xl relative overflow-hidden border border-slate-100 flex items-center justify-center">
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#15803d_1px,transparent_1px)] [background-size:16px_16px]" />
                  
                  {
    /* Decorative roads/lines on map */
  }
                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                    <path d="M 0,50 L 300,120 L 500,100" stroke="#FFFFFF" strokeWidth="6" fill="none" />
                    <path d="M 120,0 L 140,200 L 200,300" stroke="#FFFFFF" strokeWidth="4" fill="none" />
                    <path d="M 0,50 L 300,120 L 500,100" stroke="#A7F3D0" strokeWidth="2.5" fill="none" />
                    <path d="M 120,0 L 140,200 L 200,300" stroke="#A7F3D0" strokeWidth="1.5" fill="none" />
                  </svg>

                  {
    /* Marker Pin animation */
  }
                  <div className="absolute flex flex-col items-center">
                    <div className="relative flex h-8 w-8 items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <div className="w-4 h-4 rounded-full bg-emerald-600 border-2 border-white flex items-center justify-center shadow-md">
                        <MapPin className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>
                    <span className="bg-[#111827] text-white text-[9px] font-extrabold px-2 py-0.5 rounded shadow mt-1 uppercase tracking-wider font-mono">
                      FoodBridge HQ
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {
    /* Right: Interactive Contact Form */
  }
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 space-y-6 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-sm tracking-tight flex items-center gap-2">
                <MessageSquareCode className="w-5 h-5 text-emerald-600" />
                <span>Send a Message</span>
              </h3>

              <LandingContactForm />
            </div>

          </div>

        </div>
      </section>

      {
    /* FAQS - Beautiful Dropdown Accoridon */
  }
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24" id="faq-section">
        <div className="text-center space-y-2.5 mb-14">
          <span className="text-xs bg-emerald-100 text-[#16A34A] border border-[#22C55E]/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider font-display">
            Operational Guidelines
          </span>
          <h2 className="text-3xl font-black text-[#0F172A] tracking-tight font-display">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-500 text-sm">
            Everything you need to know about food safety standards, timing checkpoints, and verification checks.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
    const isOpen = openFaq === idx;
    return <div
      key={idx}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all shadow-2xs hover:shadow-xs"
    >
                <button
      type="button"
      onClick={() => setOpenFaq(isOpen ? null : idx)}
      className="w-full text-left p-5 flex justify-between items-center font-extrabold text-xs uppercase tracking-wide text-slate-800 cursor-pointer"
    >
                  <span className="pr-4">{faq.question}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? "transform rotate-180 text-[#16A34A]" : ""}`} />
                </button>
                
                {isOpen && <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      className="px-5 pb-5 pt-0 text-xs text-slate-500 leading-relaxed border-t border-slate-50 select-text font-normal"
    >
                    {faq.answer}
                  </motion.div>}
              </div>;
  })}
        </div>
      </section>

    </div>;
}
function LandingContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "GENERAL",
    message: ""
  });
  const [submitted, setSubmitted] = useState(false);
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: "", email: "", subject: "GENERAL", message: "" });
    }, 4e3);
  };
  return <>
      {submitted ? <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-3xl text-center space-y-3">
          <span className="text-emerald-700 font-black text-lg block">Thank You!</span>
          <p className="text-xs sm:text-sm text-emerald-800 font-normal leading-relaxed">
            Your message has been logged successfully. Our team will review your inquiry and respond via email within 24 hours.
          </p>
        </div> : <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Full Name</label>
              <input
    type="text"
    required
    value={formData.name}
    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
    placeholder="Your full name"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#22C55E] focus:bg-white focus:outline-none transition-all"
  />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Email Address</label>
              <input
    type="email"
    required
    value={formData.email}
    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
    placeholder="your@email.com"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#22C55E] focus:bg-white focus:outline-none transition-all"
  />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Inquiry Topic</label>
            <select
    value={formData.subject}
    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm focus:border-[#22C55E] focus:bg-white focus:outline-none transition-all text-slate-700 cursor-pointer"
  >
              <option value="GENERAL">General Platform Feedback</option>
              <option value="NGO">NGO Accreditation & Partnership</option>
              <option value="DONOR">Commercial Donor Support</option>
              <option value="VOLUNTEER">Volunteer Fleet Inquiries</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Your Message</label>
            <textarea
    required
    rows={4}
    value={formData.message}
    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
    placeholder="How can we help you?"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#22C55E] focus:bg-white focus:outline-none transition-all"
  />
          </div>

          <button
    type="submit"
    className="bg-[#22C55E] hover:bg-[#16A34A] text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center shadow-sm cursor-pointer gap-2"
  >
            <Send className="w-4 h-4" /> <span>Send Message</span>
          </button>
        </form>}
    </>;
}
