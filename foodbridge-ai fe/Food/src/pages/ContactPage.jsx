import { useState } from "react";
import { Mail, Phone, MapPin, Send, MessageSquare, Info } from "lucide-react";
export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "HACKATHON_DEMO",
    message: ""
  });
  const [submitted, setSubmitted] = useState(false);
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: "", email: "", subject: "HACKATHON_DEMO", message: "" });
    }, 4e3);
  };
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12" id="contact-page-container">
      {
    /* Header */
  }
      <div className="space-y-3 pb-8 border-b border-slate-100">
        <span className="text-[10px] bg-slate-150 text-slate-800 border border-slate-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block">
          Support Center Channels
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Contact Our Project Team
        </h1>
        <p className="text-slate-450 text-sm sm:text-base max-w-4xl font-medium leading-relaxed">
          Smart India Hackathon 2026 Core Working Model evaluation diagnostics, developer coordination, and supervisor feedback portals.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        
        {
    /* Contact Form */
  }
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 space-y-6 shadow-3xs">
          <h2 className="text-base font-black text-slate-950 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" /> 
            <span>Send Project Diagnostics Inquiry</span>
          </h2>

          {submitted ? <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-3xl text-center space-y-3">
              <span className="text-emerald-700 font-black text-lg block">Thank You!</span>
              <p className="text-xs sm:text-sm text-emerald-800 font-normal leading-relaxed">
                Mock form message logged successfully on the diagnostic server. Team coordinators will resolve sandbox inquiries shortly.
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
    placeholder="Enter your name"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Email Address</label>
                  <input
    type="email"
    required
    value={formData.email}
    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
    placeholder="Enter your email"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Category Subject</label>
                <select
    value={formData.subject}
    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all text-slate-700"
  >
                  <option value="HACKATHON_DEMO">Smart India Hackathon Evaluation Sandbox</option>
                  <option value="TECHNICAL_BUG">Core ML Python FastAPI/Spring Boot API Error</option>
                  <option value="ACQUISITION_NGO">NGO Accreditation & Certificate Queries</option>
                  <option value="OTHER">General Feedback</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Inquiry Description</label>
                <textarea
    required
    rows={4}
    value={formData.message}
    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
    placeholder="Describe your inquiry..."
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
  />
              </div>

              <button
    type="submit"
    className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center shadow-3xs cursor-pointer gap-2"
  >
                <Send className="w-4 h-4" /> <span>Submit Inquiry</span>
              </button>
            </form>}
        </div>

        {
    /* Project Team Meta Details */
  }
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-3xs">
            <h3 className="font-extrabold text-slate-950 text-xs uppercase tracking-widest pb-3 border-b border-slate-100">University Mentors</h3>
            
            <div className="space-y-5 text-xs text-slate-600 leading-relaxed font-normal">
              <div className="flex gap-3">
                <MapPin className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-extrabold text-slate-700 block text-[10px] uppercase tracking-wider">College Location</span>
                  <span className="block font-medium">Dept of Computer Science & Engineering, Green Valley Technological Institute, Karnataka</span>
                </div>
              </div>

              <div className="flex gap-3">
                <Mail className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-extrabold text-slate-700 block text-[10px] uppercase tracking-wider">Project Email ID</span>
                  <span className="block font-medium font-mono">sih-support@greenvalleyuniv.edu</span>
                </div>
              </div>

              <div className="flex gap-3">
                <Phone className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-extrabold text-slate-700 block text-[10px] uppercase tracking-wider">Team Lab Desk</span>
                  <span className="block font-medium font-mono">+91 80 4912 8740 ext 310</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3 shadow-3xs text-xs text-slate-500 font-normal">
            <h4 className="font-black text-slate-950 flex items-center gap-1.5 uppercase text-[10px] tracking-wider pb-2 border-b border-slate-100">
              <Info className="w-4 h-4 text-primary" /> Diagnostics Mode Active
            </h4>
            <p className="leading-relaxed font-medium">
              Form submit simulations log directly to local Express logs in standard REST schemas for immediate verification of client-network bindings in our container stack.
            </p>
          </div>
        </div>
        
      </div>
    </div>;
}
