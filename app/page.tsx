"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend,
} from "recharts";
import { db } from "./firebase";
import { ref, onValue, set } from "firebase/database";

// ── Data definitions ──────────────────────────────────────────────

const FAMILY = [
  { id: "gael", name: "Gael", age: "11 años", emoji: "🦁", color: "#E8A838" },
  { id: "natalia", name: "Natalia", age: "9 años", emoji: "🌸", color: "#E86B8A" },
  { id: "romina", name: "Romina", age: "9 meses", emoji: "🍼", color: "#A78BFA" },
  { id: "flor", name: "Flor", age: "37 años", emoji: "🌺", color: "#34D399" },
  { id: "richard", name: "Richard", age: "36 años", emoji: "💪", color: "#3B82F6" },
];

const ALL_ACTIVITIES = [
  { id: "lectura", label: "Lectura 20 min", icon: "📖" },
  { id: "caminata", label: "Caminata 30 min", icon: "🚶" },
  { id: "ejercicio", label: "Rutina ejercicio", icon: "🏋️" },
  { id: "orden", label: "Orden habitación", icon: "🧹" },
  { id: "agua", label: "Tomar agua", icon: "💧" },
  { id: "dientes", label: "Dientes 3 veces", icon: "🦷" },
  { id: "creativo", label: "Momento creativo 40 min", icon: "🎨" },
  { id: "tareas", label: "Realizar tareas", icon: "📝" },
  { id: "hogar", label: "Actividad del hogar", icon: "🏠" },
];

const ROMINA_ACTIVITIES = ["agua", "dientes", "orden", "creativo"];

function getActivitiesFor(memberId: string) {
  if (memberId === "romina") {
    return ALL_ACTIVITIES.filter((a) => ROMINA_ACTIVITIES.includes(a.id));
  }
  return ALL_ACTIVITIES;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateLabel(ds: string) {
  const parts = ds.split("-");
  return `${parts[2]}/${parts[1]}`;
}

function getLast7Days() {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }
  return days;
}

// ── Component ─────────────────────────────────────────────────────

export default function FamilyTracker() {
  const [data, setData] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("capture");
  const [saveStatus, setSaveStatus] = useState("");
  const [selectedDate, setSelectedDate] = useState(todayStr());

  // ── Firebase: escuchar cambios en tiempo real ───────────────────
  useEffect(() => {
    const dbRef = ref(db, "activities");
    const unsubscribe = onValue(dbRef, (snapshot) => {
      const val = snapshot.val();
      setData(val || {});
      setHydrated(true);
    });
    return () => unsubscribe();
  }, []);

  // ── Guardar en Firebase ─────────────────────────────────────────
  const saveData = useCallback(
    async (newData: Record<string, boolean>) => {
      setData(newData);
      try {
        await set(ref(db, "activities"), newData);
        setSaveStatus("✓ Sincronizado");
      } catch {
        setSaveStatus("⚠ Error al guardar");
      }
      setTimeout(() => setSaveStatus(""), 2000);
    },
    []
  );

  const toggleActivity = useCallback(
    (memberId: string, activityId: string) => {
      const key = `${selectedDate}_${memberId}_${activityId}`;
      const newData = { ...data, [key]: !data[key] };
      // Limpiar claves con valor false para mantener Firebase limpio
      const cleaned: Record<string, boolean> = {};
      Object.entries(newData).forEach(([k, v]) => {
        if (v) cleaned[k] = true;
      });
      saveData(cleaned);
    },
    [data, selectedDate, saveData]
  );

  const isChecked = useCallback(
    (memberId: string, activityId: string) => {
      return !!data[`${selectedDate}_${memberId}_${activityId}`];
    },
    [data, selectedDate]
  );

  const getMemberDayScore = useCallback(
    (memberId: string, date: string) => {
      const acts = getActivitiesFor(memberId);
      let done = 0;
      acts.forEach((a) => {
        if (data[`${date}_${memberId}_${a.id}`]) done++;
      });
      return acts.length > 0 ? Math.round((done / acts.length) * 100) : 0;
    },
    [data]
  );

  // ── Derived data ────────────────────────────────────────────────

  const weeklyData = useMemo(() => {
    const days = getLast7Days();
    return days.map((d) => {
      const row: any = { date: formatDateLabel(d) };
      FAMILY.forEach((m) => {
        row[m.id] = getMemberDayScore(m.id, d);
      });
      return row;
    });
  }, [data, getMemberDayScore]);

  const radarData = useMemo(() => {
    const days = getLast7Days();
    return ALL_ACTIVITIES.map((act) => {
      const row: any = { activity: act.icon + " " + act.label.split(" ")[0] };
      FAMILY.forEach((m) => {
        const acts = getActivitiesFor(m.id);
        if (!acts.find((a) => a.id === act.id)) {
          row[m.id] = 0;
          return;
        }
        let done = 0;
        days.forEach((d) => {
          if (data[`${d}_${m.id}_${act.id}`]) done++;
        });
        row[m.id] = Math.round((done / 7) * 100);
      });
      return row;
    });
  }, [data]);

  const streakData = useMemo(() => {
    return FAMILY.map((m) => {
      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const score = getMemberDayScore(m.id, ds);
        if (score >= 70) streak++;
        else break;
      }
      return { ...m, streak };
    });
  }, [data, getMemberDayScore]);

  // ── Render ──────────────────────────────────────────────────────

  if (!hydrated) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0F1117", color: "#E2E8F0" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🏠</div>
          <p style={{ fontSize: 18, opacity: 0.7 }}>Conectando…</p>
          <p style={{ fontSize: 13, opacity: 0.4, marginTop: 4 }}>Sincronizando datos familiares</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0F1117", color: "#E2E8F0", padding: "0 0 40px 0" }}>
      {/* ── Header ─────────────────────────────────────────────── */}
      <div style={{ background: "linear-gradient(135deg, #1a1d2e 0%, #0F1117 100%)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "24px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 900, margin: "0 auto" }}>
          <div>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 26, fontWeight: 800, margin: 0, background: "linear-gradient(135deg, #E8A838, #E86B8A, #A78BFA, #34D399, #3B82F6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Familia Tracker
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.5 }}>Hábitos diarios · Familia completa</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {saveStatus && (
              <span style={{
                fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 8,
                background: saveStatus.includes("✓") ? "rgba(52,211,153,0.15)" : "rgba(239,68,68,0.15)",
                color: saveStatus.includes("✓") ? "#34D399" : "#EF4444",
              }}>
                {saveStatus}
              </span>
            )}
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#34D399", boxShadow: "0 0 6px #34D399" }} title="Conectado en tiempo real" />
          </div>
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "16px 20px 0" }}>
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 4 }}>
          {[
            { id: "capture", label: "📋 Captura" },
            { id: "charts", label: "📊 Desempeño" },
            { id: "radar", label: "🎯 Radar" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, padding: "10px 8px", borderRadius: 10, border: "none", cursor: "pointer",
                fontSize: 14, fontWeight: 600, fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s",
                background: activeTab === tab.id ? "rgba(255,255,255,0.1)" : "transparent",
                color: activeTab === tab.id ? "#fff" : "rgba(255,255,255,0.4)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 20px 0" }}>
        {/* ═══════════════ CAPTURE TAB ═══════════════ */}
        {activeTab === "capture" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
              <label style={{ fontSize: 13, opacity: 0.5, fontWeight: 600 }}>FECHA:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", color: "#E2E8F0", fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}
              />
              {selectedDate !== todayStr() && (
                <button
                  onClick={() => setSelectedDate(todayStr())}
                  style={{ background: "rgba(59,130,246,0.15)", color: "#3B82F6", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}
                >
                  Ir a hoy
                </button>
              )}
            </div>

            {!selectedMember ? (
              <div>
                <p style={{ fontSize: 14, opacity: 0.5, marginBottom: 16, fontWeight: 500 }}>Selecciona un miembro para registrar:</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
                  {FAMILY.map((m) => {
                    const score = getMemberDayScore(m.id, selectedDate);
                    return (
                      <button
                        key={m.id}
                        onClick={() => setSelectedMember(m.id)}
                        style={{
                          background: `linear-gradient(135deg, ${m.color}15, ${m.color}08)`,
                          border: `1px solid ${m.color}30`, borderRadius: 16, padding: "20px 16px",
                          cursor: "pointer", textAlign: "center", transition: "all 0.2s",
                        }}
                      >
                        <div style={{ fontSize: 36, marginBottom: 8 }}>{m.emoji}</div>
                        <div style={{ color: "#E2E8F0", fontWeight: 700, fontSize: 16 }}>{m.name}</div>
                        <div style={{ marginTop: 10, background: "rgba(0,0,0,0.3)", borderRadius: 20, height: 6, overflow: "hidden" }}>
                          <div style={{ width: `${score}%`, height: "100%", background: m.color, borderRadius: 20, transition: "width 0.4s" }} />
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: m.color, marginTop: 6 }}>{score}%</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const m = FAMILY.find((f) => f.id === selectedMember)!;
                const acts = getActivitiesFor(m.id);
                const done = acts.filter((a) => isChecked(m.id, a.id)).length;
                const pct = acts.length > 0 ? Math.round((done / acts.length) * 100) : 0;
                return (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button onClick={() => setSelectedMember(null)} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 8, padding: "8px 12px", color: "#E2E8F0", cursor: "pointer", fontSize: 14, fontFamily: "'DM Sans', sans-serif" }}>
                          ← Atrás
                        </button>
                        <span style={{ fontSize: 28 }}>{m.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 18 }}>{m.name}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "'Outfit', sans-serif", color: m.color }}>{pct}%</div>
                        <div style={{ fontSize: 12, opacity: 0.5 }}>{done}/{acts.length} actividades</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {acts.map((a) => {
                        const checked = isChecked(m.id, a.id);
                        return (
                          <button
                            key={a.id}
                            onClick={() => toggleActivity(m.id, a.id)}
                            style={{
                              display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 12,
                              background: checked ? `${m.color}18` : "rgba(255,255,255,0.03)",
                              border: `1px solid ${checked ? m.color + "40" : "rgba(255,255,255,0.06)"}`,
                              cursor: "pointer", transition: "all 0.2s", width: "100%", textAlign: "left",
                            }}
                          >
                            <div
                              style={{
                                width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                                background: checked ? m.color : "rgba(255,255,255,0.06)",
                                border: checked ? "none" : "2px solid rgba(255,255,255,0.15)",
                                fontSize: 14, color: "#fff", fontWeight: 700, transition: "all 0.2s",
                              }}
                            >
                              {checked ? "✓" : ""}
                            </div>
                            <span style={{ fontSize: 20 }}>{a.icon}</span>
                            <span style={{ fontSize: 15, fontWeight: checked ? 600 : 400, color: checked ? "#fff" : "rgba(255,255,255,0.6)" }}>
                              {a.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ═══════════════ CHARTS TAB ═══════════════ */}
        {activeTab === "charts" && (
          <div>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>Desempeño semanal</h2>
            <p style={{ fontSize: 13, opacity: 0.4, margin: "0 0 20px" }}>% de actividades completadas por día (últimos 7 días)</p>

            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "20px 12px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData} barCategoryGap="20%">
                  <XAxis dataKey="date" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={{ background: "#1a1d2e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 13, color: "#E2E8F0" }} formatter={(v: number) => `${v}%`} />
                  {FAMILY.map((m) => (
                    <Bar key={m.id} dataKey={m.id} name={m.name} fill={m.color} radius={[4, 4, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, margin: "28px 0 12px" }}>🔥 Rachas activas</h3>
            <p style={{ fontSize: 13, opacity: 0.4, margin: "0 0 16px" }}>Días consecutivos con ≥70% de cumplimiento</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
              {streakData.map((m) => (
                <div key={m.id} style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${m.color}25`, borderRadius: 14, padding: 16, textAlign: "center" }}>
                  <div style={{ fontSize: 28 }}>{m.emoji}</div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginTop: 4 }}>{m.name}</div>
                  <div style={{ fontSize: 32, fontWeight: 800, fontFamily: "'Outfit', sans-serif", color: m.color, marginTop: 6 }}>{m.streak}</div>
                  <div style={{ fontSize: 11, opacity: 0.4 }}>días seguidos</div>
                </div>
              ))}
            </div>

            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, margin: "28px 0 12px" }}>Resumen del día: {formatDateLabel(selectedDate)}</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, fontSize: 13 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: "10px 12px", borderBottom: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>
                      Actividad
                    </th>
                    {FAMILY.map((m) => (
                      <th key={m.id} style={{ textAlign: "center", padding: "10px 8px", borderBottom: "1px solid rgba(255,255,255,0.08)", color: m.color, fontWeight: 600, fontSize: 12 }}>
                        {m.emoji}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ALL_ACTIVITIES.map((a) => (
                    <tr key={a.id}>
                      <td style={{ padding: "10px 12px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 13, opacity: 0.8 }}>
                        {a.icon} {a.label}
                      </td>
                      {FAMILY.map((m) => {
                        const applicable = getActivitiesFor(m.id).find((x) => x.id === a.id);
                        const done = data[`${selectedDate}_${m.id}_${a.id}`];
                        return (
                          <td key={m.id} style={{ textAlign: "center", padding: "10px 8px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                            {!applicable ? (
                              <span style={{ opacity: 0.2 }}>—</span>
                            ) : done ? (
                              <span style={{ color: m.color, fontSize: 16 }}>✓</span>
                            ) : (
                              <span style={{ opacity: 0.2 }}>○</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════════ RADAR TAB ═══════════════ */}
        {activeTab === "radar" && (
          <div>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>Radar por actividad</h2>
            <p style={{ fontSize: 13, opacity: 0.4, margin: "0 0 20px" }}>% cumplimiento por actividad en los últimos 7 días</p>

            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "20px 0 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
              <ResponsiveContainer width="100%" height={400}>
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="65%">
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="activity" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }} tickFormatter={(v) => `${v}%`} />
                  {FAMILY.map((m) => (
                    <Radar key={m.id} name={m.name} dataKey={m.id} stroke={m.color} fill={m.color} fillOpacity={0.1} strokeWidth={2} />
                  ))}
                  <Legend wrapperStyle={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, margin: "28px 0 16px" }}>Detalle individual (7 días)</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {FAMILY.map((m) => {
                const acts = getActivitiesFor(m.id);
                const days = getLast7Days();
                return (
                  <div key={m.id} style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${m.color}20`, borderRadius: 14, padding: "16px 18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                      <span style={{ fontSize: 22 }}>{m.emoji}</span>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>{m.name}</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {acts.map((a) => {
                        let count = 0;
                        days.forEach((d) => {
                          if (data[`${d}_${m.id}_${a.id}`]) count++;
                        });
                        const pct = Math.round((count / 7) * 100);
                        return (
                          <div
                            key={a.id}
                            style={{
                              background: pct >= 70 ? `${m.color}20` : "rgba(255,255,255,0.04)",
                              border: `1px solid ${pct >= 70 ? m.color + "40" : "rgba(255,255,255,0.06)"}`,
                              borderRadius: 10, padding: "8px 12px", fontSize: 12, minWidth: 100,
                            }}
                          >
                            <div>{a.icon} {a.label.split(" ")[0]}</div>
                            <div style={{ fontWeight: 700, color: pct >= 70 ? m.color : "rgba(255,255,255,0.4)", fontSize: 16, marginTop: 2 }}>
                              {count}/7 <span style={{ fontSize: 11, fontWeight: 400 }}>({pct}%)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
