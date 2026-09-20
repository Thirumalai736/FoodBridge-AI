import { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
export default function FAQPage() {
  const [openIdx, setOpenIdx] = useState(0);
  const list = [
    {
      q: "How does the surplus estimation calculator work?",
      a: "The calculator estimates likely leftovers using historical dining logs, event categories, and guest counts. This assists chefs and coordinators in adjusting subsequent prep batches and minimizing avoidable raw cost waste."
    },
    {
      q: "How is food safety verified?",
      a: "Preparation temperatures and packing times are checked. Donors assess the smell, look, and freshness of each lot. Food that does not meet high sanitary and temperature standards is rejected immediately, keeping all redistribution chains safe."
    },
    {
      q: "How are NGOs matched with available food?",
      a: "Surplus batches are routed based on distance, the NGO's current pantry capacity, and food categories. The closest compatible NGO centers are alerted to claim the available lot or dispatch custom pickups."
    },
    {
      q: "What do volunteers do?",
      a: "Volunteers handle local transport. Since many NGOs lack dedicated delivery trucks, nearby volunteers use bikes or cars to pick up insulated food lots from venues and transport them directly to shelter kitchens."
    },
    {
      q: "Why does my NGO profile show as pending on signup?",
      a: "To ensure food security and safety standards, our team reviews kitchen details and capacity files for all new NGOs. Once verified, profiles are activated so you can claim incoming donations."
    }
  ];
  return <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10" id="faq-page-container">
      {
    /* Title */
  }
      <div className="text-center space-y-2 pb-6 border-b border-slate-100">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mb-2 shadow-3xs">
          <HelpCircle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Common Questions
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
          Operational answers and logistics guidelines for the FoodBridge network.
        </p>
      </div>

      {
    /* Accordion List */
  }
      <div className="space-y-4" id="faq-accordion-list">
        {list.map((item, idx) => {
    const isOpen = openIdx === idx;
    return <div key={idx} className="bg-white border border-slate-200 rounded-2xl shadow-3xs overflow-hidden transition-all duration-200">
              <button
      onClick={() => setOpenIdx(isOpen ? null : idx)}
      className="w-full text-left px-5 py-4 flex justify-between items-center bg-slate-50/40 hover:bg-slate-50 transition-colors font-extrabold text-slate-800 text-xs sm:text-sm cursor-pointer"
    >
                <span className="pr-4">{item.q}</span>
                {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
              </button>
              {isOpen && <div className="px-5 py-4 border-t border-slate-100 text-xs text-slate-600 leading-relaxed bg-white font-normal">
                  {item.a}
                </div>}
            </div>;
  })}
      </div>
    </div>;
}
