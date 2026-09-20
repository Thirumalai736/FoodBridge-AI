import { BookOpen, Cpu, Layers, ShieldCheck } from "lucide-react";
export default function AboutPage() {
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12" id="about-page-container">
      {
    /* Title Header */
  }
      <div className="space-y-3 pb-8 border-b border-slate-100">
        <span className="text-[10px] bg-slate-150 text-slate-800 border border-slate-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block">
          SIH Project Portfolio
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight" id="about-title">
          About FoodBridge AI
        </h1>
        <p className="text-slate-450 text-sm sm:text-base max-w-4xl font-medium leading-relaxed">
          A state-of-the-art waste mitigation platform engineered to align bulk surplus with critical food demand centers using machine learning models.
        </p>
      </div>

      {
    /* Main content grid */
  }
      <div className="grid lg:grid-cols-12 gap-8">
        
        {
    /* Left column main features */
  }
        <div className="lg:col-span-8 space-y-8">
          
          {
    /* Problem Statement */
  }
          <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-3xs">
            <h2 className="text-base font-black text-slate-950 tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-slate-800" /> 
              <span>Problem Statement & Context</span>
            </h2>
            <div className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-4 font-normal">
              <p>
                In solid-waste management sectors across municipal corporations, surplus bulk-catering waste (arising from hostels, hotels, events, wedding banquets, and large institutional canteens) presents a dual challenge:
              </p>
              <ul className="space-y-3 pl-1">
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                  <span><b>Severe Methane Generation</b>: Organic food waste deposited in standard public landfills decomposes anaerobically, contributing heavily to greenhouse gases.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                  <span><b>Ineffective Redistribution Channels</b>: Food-rescue NGOs operate without on-demand visibility over where, when, and what surplus batches are waiting.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                  <span><b>Critical Safety Hazards</b>: Unregulated secondary distribution of warm-pantry food without strict core temperature logs risks microbial outbreaks, exposing vulnerable cohorts to toxic spoilage.</span>
                </li>
              </ul>
            </div>
          </section>

          {
    /* Solution Proposed */
  }
          <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-3xs">
            <h2 className="text-base font-black text-slate-950 tracking-tight flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" /> 
              <span>Proposed Solution Strategy</span>
            </h2>
            <div className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
              <p>
                <b>FoodBridge AI</b> implements an active digital twin of food surplus logistics. The system empowers hotel managers to run on-site physical analysis on temperature, acidity pH, olfactory notes, and visual parameters which evaluates an instant digital code: <b>Food Safety Badge</b> (Safe, Warning, or Unsafe). Only Safe batches can enter active queues.
              </p>
              <p>
                In parallel, we execute a <b>Random Forest Regressor</b> in our AI engine to optimize subsequent preparations, while calculating real-time matching indexes against approved receiving community kitchens.
              </p>
            </div>
          </section>

          {
    /* Architecture Stack */
  }
          <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-3xs">
            <h2 className="text-base font-black text-slate-950 tracking-tight flex items-center gap-2">
              <Cpu className="w-5 h-5 text-indigo-500" /> 
              <span>Academic Tech Stack Implementation</span>
            </h2>
            
            <div className="grid sm:grid-cols-2 gap-4 text-xs font-mono text-slate-600">
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/45">
                <span className="font-extrabold text-primary block mb-1 text-[11px] uppercase tracking-wider">Frontend Layer</span>
                React 18 + Vite, Redux Toolkit, Tailwind CSS v4, Lucide Icon Pack, Recharts Engine.
              </div>
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/45">
                <span className="font-extrabold text-[#0284C7] block mb-1 text-[11px] uppercase tracking-wider">Backend Service Layer</span>
                Spring Boot (v3.2.x), Spring Security with JWT validation tokens, Hibernate JPA, REST Endpoints.
              </div>
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/45">
                <span className="font-extrabold text-indigo-500 block mb-1 text-[11px] uppercase tracking-wider">AI Prediction Engine</span>
                Python FastAPI microservice, Scikit-Learn Pipeline, Pandas/NumPy preprocessing, Random Forest Regressor pkl.
              </div>
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/45">
                <span className="font-extrabold text-slate-700 block mb-1 text-[11px] uppercase tracking-wider">Database Layer</span>
                MySQL 8.0, 9 relational schema tables with integrity constraints and indexing on location coordinates.
              </div>
            </div>
          </section>
        </div>

        {
    /* Right column sidebar */
  }
        <div className="lg:col-span-4 space-y-8">
          
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-3xs" id="about-sidebar-meta">
            <h3 className="font-black text-slate-950 text-xs uppercase tracking-widest pb-3 border-b border-slate-100">Project Details</h3>
            
            <div className="space-y-4 text-xs">
              <div className="space-y-0.5">
                <span className="text-slate-400 font-extrabold block text-[10px] uppercase tracking-wider">Project Title:</span>
                <span className="text-slate-800 font-bold block">FoodBridge AI Platform</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400 font-extrabold block text-[10px] uppercase tracking-wider">Submission Category:</span>
                <span className="text-slate-800 font-bold block">Smart Cities & Waste Management (SIH-2026-042)</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400 font-extrabold block text-[10px] uppercase tracking-wider">Database Paradigm:</span>
                <span className="text-slate-800 font-bold block">9-Relational Schema, InnoDB Engine</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400 font-extrabold block text-[10px] uppercase tracking-wider">Developed By:</span>
                <span className="text-slate-800 font-bold block">University Hackathon Team (Beta Sandbox)</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-3xs text-xs text-slate-500 font-normal">
            <h4 className="font-black text-slate-950 flex items-center gap-1.5 uppercase text-[10px] tracking-wider pb-2 border-b border-slate-100">
              <ShieldCheck className="w-4 h-4 text-primary" /> Core Model Integrity
            </h4>
            <p className="leading-relaxed font-medium">
              Prediction weights represent models fitted on 500+ institutional catering logs. Results achieve over 92% R2 score prediction intervals, preventing surplus food from decay beforehand.
            </p>
          </div>
        </div>
        
      </div>
    </div>;
}
