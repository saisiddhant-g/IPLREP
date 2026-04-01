import { useEffect, useState } from "react";
import Papa from "papaparse";
import { motion, AnimatePresence } from "motion/react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
} from "recharts";
import { 
  TrendingUp, 
  Activity, 
  Loader2, 
  ArrowUpRight, 
  Target, 
  Shield, 
  LayoutDashboard,
  Calendar,
  MapPin,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface IPLData {
  MatchID: string;
  Date: string;
  Team: string;
  Opponent: string;
  Venue: string;
  Runs: string;
  Wickets: string;
  Overs: string;
  StrikeRate: string;
  Economy: string;
  Result: string;
}

interface TrendPoint {
  match: number;
  cumulativeWins: number;
  cumulativeRuns: number;
  strikeRate: number;
  economy: number;
  wickets: number;
  date: string;
  opponent: string;
  result: string;
}

const TEAM_COLORS: Record<string, string> = {
  "CSK": "#FDB913", // Yellow
  "MI": "#004BA0",  // Blue
  "RCB": "#EC1C24", // Red
  "RR": "#EA1A85",  // Pink
  "KKR": "#3A225D", // Purple
  "LSG": "#0057E2", // Blue
  "DC": "#00008B",  // Blue
  "GT": "#1B2133",  // Dark Blue
  "SRH": "#F26522", // Orange
  "PBKS": "#D71920", // Red
};

const TEAM_GRADIENTS: Record<string, string> = {
  "DC": "from-[#00008B] to-[#EF1B23]", // Blue and Red
  "GT": "from-[#1B2133] to-[#B3995D]", // Dark Blue and Gold
  "LSG": "from-[#0057E2] to-[#FF324D]", // Blue and Red
};

const TEAM_LOGOS: Record<string, string> = {
  "CSK": "https://documents.iplt20.com/ipl/CSK/logos/CSK.png",
  "MI": "https://documents.iplt20.com/ipl/MI/logos/MI.png",
  "RCB": "https://documents.iplt20.com/ipl/RCB/logos/RCB.png",
  "KKR": "https://documents.iplt20.com/ipl/KKR/logos/KKR.png",
  "SRH": "https://documents.iplt20.com/ipl/SRH/logos/SRH.png",
  "DC": "https://documents.iplt20.com/ipl/DC/logos/DC.png",
  "RR": "https://documents.iplt20.com/ipl/RR/logos/RR.png",
  "PBKS": "https://documents.iplt20.com/ipl/PBKS/logos/PBKS.png",
  "GT": "https://documents.iplt20.com/ipl/GT/logos/GT.png",
  "LSG": "https://documents.iplt20.com/ipl/LSG/logos/LSG.png"
};

export default function App() {
  const [trends, setTrends] = useState<Record<string, TrendPoint[]>>({});
  const [teams, setTeams] = useState<string[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<string>("");
  const [selectedSeason, setSelectedSeason] = useState<string>("2024");
  const [selectedVenue, setSelectedVenue] = useState<string>("All");
  const [availableVenues, setAvailableVenues] = useState<string[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedVenue("All");
  }, [selectedSeason]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch("/advanced_ipl_dataset_500.csv");
        if (!response.ok) {
          throw new Error("Failed to fetch data");
        }
        const csvText = await response.text();

        Papa.parse<IPLData>(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            const rawData = results.data;
            const teamTrends: Record<string, TrendPoint[]> = {};
            const teamWins: Record<string, number> = {};
            const teamRuns: Record<string, number> = {};
            const teamMatchCount: Record<string, number> = {};
            const venuesSet = new Set<string>();

            rawData.forEach((row) => {
              const team = row.Team;
              if (!team) return;

              // Filter by season if date exists
              let isCorrectSeason = true;
              if (row.Date) {
                const year = row.Date.split('-')[0] || row.Date.split('/')[2];
                if (year) {
                  if (selectedSeason === "2024" && !year.includes("2024")) isCorrectSeason = false;
                  if (selectedSeason === "2025" && !year.includes("2025")) isCorrectSeason = false;
                }
              }

              if (isCorrectSeason) {
                if (row.Venue) venuesSet.add(row.Venue);
              } else {
                return;
              }

              // Apply Venue Filter
              if (selectedVenue !== "All" && row.Venue !== selectedVenue) {
                return;
              }

              if (!teamTrends[team]) {
                teamTrends[team] = [];
                teamWins[team] = 0;
                teamRuns[team] = 0;
                teamMatchCount[team] = 0;
              }

              teamMatchCount[team]++;
              if (row.Result === "Win") teamWins[team]++;
              
              const runs = parseFloat(row.Runs) || 0;
              const sr = parseFloat(row.StrikeRate) || 0;
              const eco = parseFloat(row.Economy) || 0;
              const wkt = parseInt(row.Wickets) || 0;
              
              teamRuns[team] += runs;

              teamTrends[team].push({
                match: teamMatchCount[team],
                cumulativeWins: teamWins[team],
                cumulativeRuns: teamRuns[team],
                strikeRate: sr,
                economy: eco,
                wickets: wkt,
                date: row.Date,
                opponent: row.Opponent,
                result: row.Result,
              });
            });

            const teamList = Object.keys(teamTrends).sort();
            setTrends(teamTrends);
            setTeams(teamList);
            setAvailableVenues(Array.from(venuesSet).sort());
            
            if (teamList.length > 0 && !teamList.includes(selectedTeam)) {
              setSelectedTeam(teamList[0]);
            }
            setLoading(false);
          },
          error: (err: Error) => {
            setError(err.message);
            setLoading(false);
          },
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "An unknown error occurred");
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedSeason, selectedVenue]);

  const slides = [
    { id: "velocity", title: "Win Velocity", icon: TrendingUp },
    { id: "batting", title: "Batting Index", icon: Target },
    { id: "bowling", title: "Bowling Index", icon: Shield },
    { id: "history", title: "Match History", icon: Calendar },
  ];

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center text-white p-4">
        <Loader2 className="w-12 h-12 animate-spin text-emerald-500 mb-4" />
        <p className="text-xl font-medium font-mono tracking-tighter">SYNCING IPL TERMINAL...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center text-white p-4">
        <div className="bg-red-500/10 border border-red-500/50 p-6 rounded-2xl max-w-md text-center">
          <h2 className="text-2xl font-bold text-red-500 mb-2 font-mono">CRITICAL_FAILURE</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-red-500 hover:bg-red-600 rounded-full transition-colors font-medium"
          >
            REBOOT_SYSTEM
          </button>
        </div>
      </div>
    );
  }

  const currentTrend = trends[selectedTeam] || [];
  const lastPoint = currentTrend[currentTrend.length - 1];
  const teamColor = TEAM_COLORS[selectedTeam] || "#10b981";
  const teamGradient = TEAM_GRADIENTS[selectedTeam] || `from-[${teamColor}] to-black`;

  return (
    <div className="min-h-screen bg-[#020617] text-white p-4 md:p-8 font-sans selection:bg-emerald-500/30 overflow-x-hidden">
      {/* Header Section */}
      <header className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex-1">
            <div className="flex items-center gap-6 mb-4">
              <div className={cn(
                "w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center shadow-2xl relative group p-2",
                "transition-all duration-500 ease-out",
                selectedTeam === "DC" || selectedTeam === "GT" ? `bg-gradient-to-br ${teamGradient}` : ""
              )} style={{ 
                backgroundColor: TEAM_COLORS[selectedTeam],
                boxShadow: `0 0 30px ${TEAM_COLORS[selectedTeam]}60`
              }}>
                <AnimatePresence mode="wait">
                  <motion.img
                    key={selectedTeam}
                    src={TEAM_LOGOS[selectedTeam]}
                    alt={`${selectedTeam} Logo`}
                    className="w-full h-full object-contain drop-shadow-xl"
                    initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.5, opacity: 0, rotate: 20 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20 }}
                    referrerPolicy="no-referrer"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl pointer-events-none" />
              </div>
              <div>
                <h1 className="text-4xl md:text-6xl font-black tracking-tighter italic uppercase leading-none">
                  {selectedTeam} <span className="text-gray-500">INSIGHTS</span>
                </h1>
                <div className="flex items-center gap-4 mt-2">
                  <p className="text-gray-500 font-mono text-sm uppercase tracking-widest">
                    Advanced Performance Metrics • Season {selectedSeason}
                  </p>
                  <div className="flex bg-white/5 p-1 rounded-lg border border-white/10">
                    {["2024", "2025"].map((season) => (
                      <button
                        key={season}
                        onClick={() => setSelectedSeason(season)}
                        className={cn(
                          "px-3 py-1 rounded-md text-[10px] font-bold transition-all uppercase tracking-tighter",
                          selectedSeason === season 
                            ? "bg-white text-black" 
                            : "text-gray-500 hover:text-white"
                        )}
                      >
                        {season}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-lg border border-white/10">
                    <MapPin className="w-3 h-3 text-emerald-500" />
                    <select 
                      value={selectedVenue}
                      onChange={(e) => setSelectedVenue(e.target.value)}
                      className="bg-transparent text-[10px] font-bold uppercase tracking-tighter outline-none cursor-pointer text-gray-400 hover:text-white transition-colors"
                    >
                      <option value="All" className="bg-[#020617]">All Venues</option>
                      {availableVenues.map(v => (
                        <option key={v} value={v} className="bg-[#020617]">{v}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-[#0f172a] p-2 rounded-2xl border border-white/5">
            {teams.map((team) => (
              <button
                key={team}
                onClick={() => setSelectedTeam(team)}
                className={cn(
                  "px-3 py-2 rounded-xl text-xs font-bold transition-all uppercase tracking-tighter border flex items-center gap-2",
                  selectedTeam === team 
                    ? "bg-white text-black border-white" 
                    : "bg-transparent text-gray-500 border-transparent hover:border-white/20"
                )}
              >
                <img 
                  src={TEAM_LOGOS[team]} 
                  alt={team} 
                  className="w-4 h-4 object-contain"
                  referrerPolicy="no-referrer"
                />
                {team}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto relative">
        {/* Navigation Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => setCurrentSlide(index)}
                className={cn(
                  "px-4 py-2 rounded-lg text-xs font-mono uppercase transition-all flex items-center gap-2",
                  currentSlide === index 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "text-gray-500 hover:text-white"
                )}
              >
                <slide.icon className="w-3 h-3" />
                {slide.title}
              </button>
            ))}
          </div>
          
          <div className="flex gap-2">
            <button onClick={prevSlide} className="p-2 bg-[#0f172a] rounded-lg border border-white/5 hover:border-white/20 transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={nextSlide} className="p-2 bg-[#0f172a] rounded-lg border border-white/5 hover:border-white/20 transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Slides Container */}
        <div className="grid grid-cols-1 gap-8 min-h-[600px]">
          {currentTrend.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 bg-[#0f172a] border border-white/5 rounded-3xl shadow-2xl">
              <Loader2 className="w-12 h-12 text-gray-500 animate-spin mb-4" />
              <h2 className="text-2xl font-black text-gray-400 uppercase tracking-tighter italic">No Data Available</h2>
              <p className="text-gray-500 font-mono text-sm uppercase mt-2">No match records found for {selectedTeam} in Season {selectedSeason}</p>
            </div>
          ) : (
            <>
              {/* Slide 1: Win Velocity (Stock Style) */}
              {currentSlide === 0 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
                  <div className="relative z-10 mb-8">
                    <h2 className="text-2xl font-bold flex items-center gap-2 font-mono uppercase">
                      <TrendingUp className="w-6 h-6 text-emerald-500" />
                      Win Velocity Index
                    </h2>
                    <p className="text-gray-500 text-sm font-mono uppercase">Cumulative victories across match sequence</p>
                  </div>
                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={currentTrend}>
                        <defs>
                          <linearGradient id="colorWins" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={teamColor} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={teamColor} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="match" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#020617", border: `1px solid ${teamColor}33`, borderRadius: "12px", fontFamily: "monospace" }}
                          itemStyle={{ color: teamColor }}
                        />
                        <Area type="monotone" dataKey="cumulativeWins" stroke={teamColor} strokeWidth={3} fillOpacity={1} fill="url(#colorWins)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl">
                    <h3 className="text-gray-500 text-xs font-mono uppercase mb-4 tracking-widest">Current Standing</h3>
                    <div className="text-6xl font-black text-emerald-400 mb-2">{lastPoint?.cumulativeWins}</div>
                    <div className="text-sm font-mono text-gray-400 uppercase">Total Wins Secured</div>
                    <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                      <span className="text-xs font-mono text-gray-500 uppercase">Win Rate</span>
                      <span className="text-emerald-400 font-bold">{((lastPoint?.cumulativeWins / lastPoint?.match) * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  
                  <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl">
                    <h3 className="text-gray-500 text-xs font-mono uppercase mb-4 tracking-widest">Run Accumulation</h3>
                    <div className="text-4xl font-black text-blue-400 mb-2">{lastPoint?.cumulativeRuns}</div>
                    <div className="text-sm font-mono text-gray-400 uppercase">Season Runs Total</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slide 2: Batting Index (Strike Rate) */}
          {currentSlide === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold flex items-center gap-2 font-mono uppercase">
                    <Target className="w-6 h-6 text-orange-500" />
                    Strike Rate Volatility
                  </h2>
                  <p className="text-gray-500 text-sm font-mono uppercase">Match-by-match aggressive scoring index</p>
                </div>
                <div className="h-[450px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={currentTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="match" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} domain={['dataMin - 10', 'dataMax + 10']} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#020617", border: "1px solid rgba(249, 115, 22, 0.2)", borderRadius: "12px", fontFamily: "monospace" }}
                        itemStyle={{ color: "#f97316" }}
                      />
                      <Line type="stepAfter" dataKey="strikeRate" stroke="#f97316" strokeWidth={3} dot={{ r: 4, fill: "#f97316" }} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Slide 3: Bowling Index (Wickets & Economy) */}
          {currentSlide === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl">
                  <h2 className="text-xl font-bold mb-6 font-mono uppercase flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-500" />
                    Wicket Distribution
                  </h2>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={currentTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="match" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: "#020617", border: "1px solid rgba(59, 130, 246, 0.2)", borderRadius: "12px" }} />
                        <Bar dataKey="wickets" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-8 shadow-2xl">
                  <h2 className="text-xl font-bold mb-6 font-mono uppercase flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-500" />
                    Economy Rate Trend
                  </h2>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={currentTrend}>
                        <XAxis dataKey="match" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: "#020617", border: "1px solid rgba(168, 85, 247, 0.2)", borderRadius: "12px" }} />
                        <Area type="monotone" dataKey="economy" stroke="#a855f7" fill="#a855f7" fillOpacity={0.1} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slide 4: Match History */}
          {currentSlide === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="bg-[#0f172a] border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-white/5">
                  <h2 className="text-2xl font-bold font-mono uppercase">Match Log</h2>
                  <p className="text-gray-500 text-sm font-mono uppercase">Complete historical match data for {selectedTeam}</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-sm">
                    <thead>
                      <tr className="bg-white/5 text-gray-400 uppercase">
                        <th className="px-6 py-4 font-bold">Date</th>
                        <th className="px-6 py-4 font-bold">Opponent</th>
                        <th className="px-6 py-4 font-bold">Result</th>
                        <th className="px-6 py-4 font-bold text-right">Runs</th>
                        <th className="px-6 py-4 font-bold text-right">Wkts</th>
                        <th className="px-6 py-4 font-bold text-right">SR</th>
                        <th className="px-6 py-4 font-bold text-right">Eco</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {currentTrend.slice().reverse().map((match, idx) => (
                        <tr key={idx} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 text-gray-400">{match.date}</td>
                          <td className="px-6 py-4 font-bold flex items-center gap-2">
                            <img 
                              src={TEAM_LOGOS[match.opponent]} 
                              alt={match.opponent} 
                              className="w-4 h-4 object-contain"
                              referrerPolicy="no-referrer"
                            />
                            {match.opponent}
                          </td>
                          <td className="px-6 py-4">
                            <span className={cn(
                              "px-2 py-1 rounded text-[10px] font-bold uppercase",
                              match.result === "Win" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                            )}>
                              {match.result}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-bold">{match.cumulativeRuns - (currentTrend[currentTrend.indexOf(match)-1]?.cumulativeRuns || 0)}</td>
                          <td className="px-6 py-4 text-right">{match.wickets}</td>
                          <td className="px-6 py-4 text-right text-orange-400">{match.strikeRate}</td>
                          <td className="px-6 py-4 text-right text-purple-400">{match.economy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  </div>

      <footer className="max-w-7xl mx-auto mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-600 text-xs font-mono uppercase tracking-widest">
        <div className="flex items-center gap-4">
          <p>© 2026 IPL_MARKET_TERMINAL_V3.0</p>
          <span className="text-white/10">|</span>
          <p>DATA_SOURCE: ADVANCED_IPL_500</p>
        </div>
        <div className="flex gap-6">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            SYSTEM_ONLINE
          </span>
          <span>ENCRYPTION: AES_256</span>
        </div>
      </footer>
    </div>
  );
}
