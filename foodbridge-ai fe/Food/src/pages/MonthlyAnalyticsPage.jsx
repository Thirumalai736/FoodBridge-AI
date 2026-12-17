import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarRange,
  Leaf,
  ShoppingBag,
  Star,
  ArrowLeft,
  Filter
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { api } from "../services/api";
import { buildMonthlyAnalytics, selectMonthData } from "../utils/monthlyAnalytics";

export default function MonthlyAnalyticsPage() {
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("All months");

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const data = await api.donations.getAll();
        if (isMounted) {
          setDonations(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to load monthly analytics data:", error);
        if (isMounted) {
          setDonations([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const monthlyData = useMemo(() => buildMonthlyAnalytics(donations), [donations]);

  const monthOptions = useMemo(() => {
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const available = new Set(monthlyData.map((entry) => entry.month));
    const ordered = monthNames.filter((month) => available.has(month) || month === "All months");
    return ["All months", ...monthNames];
  }, [monthlyData]);

  const filteredChartData = useMemo(() => {
    if (!selectedMonth || selectedMonth === "All months") {
      return monthlyData;
    }
    return selectMonthData(monthlyData, selectedMonth, donations);
  }, [monthlyData, donations, selectedMonth]);

  const summary = useMemo(() => {
    const source = filteredChartData.length > 0 ? filteredChartData : [{ orderCount: 0, totalFoodKg: 0, averageRating: 0 }];
    return {
      orders: source.reduce((sum, item) => sum + (Number(item.orderCount) || 0), 0),
      foodKg: Number(source.reduce((sum, item) => sum + (Number(item.totalFoodKg) || 0), 0).toFixed(2)),
      averageRating: source.length > 0
        ? Number((source.reduce((sum, item) => sum + (Number(item.averageRating) || 0), 0) / source.length).toFixed(2))
        : 0
    };
  }, [filteredChartData]);

  const selectedLabel = selectedMonth === "All months" ? "All months" : selectedMonth;

  return (
    <div className="min-h-screen bg-[#f4f7f4] text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </button>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-emerald-700">
            <CalendarRange className="h-3.5 w-3.5" />
            Monthly operational analytics
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <div className="border-b border-slate-200 bg-gradient-to-r from-emerald-50 via-white to-slate-50 px-6 py-8 sm:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.28em] text-slate-600">
                  <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                  Analytics dashboard
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                  Monthly FoodBridge Insights
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                  Real monthly metrics sourced from the live donation database. Filter by month to inspect a single reporting period and compare performance across the year.
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                <Filter className="h-4 w-4 text-slate-500" />
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500" htmlFor="monthFilter">
                  Month
                </label>
                <select
                  id="monthFilter"
                  value={selectedMonth}
                  onChange={(event) => setSelectedMonth(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white"
                >
                  {monthOptions.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="px-6 py-8 sm:px-8">
            {loading ? (
              <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-sm font-semibold text-slate-500">
                Loading monthly statistics...
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <ShoppingBag className="h-4 w-4 text-emerald-600" />
                      Total orders
                    </div>
                    <div className="mt-4 text-3xl font-black text-slate-900">{summary.orders}</div>
                    <div className="mt-1 text-xs text-slate-500">Records during {selectedLabel}</div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <Leaf className="h-4 w-4 text-blue-600" />
                      Food amount
                    </div>
                    <div className="mt-4 text-3xl font-black text-slate-900">{summary.foodKg} kg</div>
                    <div className="mt-1 text-xs text-slate-500">Cumulative food rescued</div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <Star className="h-4 w-4 text-amber-500" />
                      App rating
                    </div>
                    <div className="mt-4 text-3xl font-black text-slate-900">{summary.averageRating || 0}</div>
                    <div className="mt-1 text-xs text-slate-500">Average rating across selected month</div>
                  </div>
                </div>

                <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm sm:p-6">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">Monthly comparison graph</h2>
                      <p className="text-xs text-slate-500">Orders, food amount, and app ratings are shown for the chosen month range.</p>
                    </div>
                    <div className="inline-flex w-fit items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
                      {selectedLabel}
                    </div>
                  </div>

                  {filteredChartData.length === 0 ? (
                    <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white text-sm font-semibold text-slate-500">
                      No donations were found for the selected month.
                    </div>
                  ) : (
                    <div className="h-[380px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={filteredChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: "#475569" }} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{
                              borderRadius: 12,
                              border: "1px solid #E2E8F0",
                              backgroundColor: "#ffffff",
                              color: "#0f172a",
                              fontSize: 11,
                              fontWeight: 600,
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Line type="monotone" dataKey="orderCount" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Orders" />
                          <Line type="monotone" dataKey="totalFoodKg" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Food (kg)" />
                          <Line type="monotone" dataKey="averageRating" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="App rating" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
