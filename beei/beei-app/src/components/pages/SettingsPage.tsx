"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../AuthProvider";
import {
  HiOutlineCog6Tooth,
  HiOutlineUserCircle,
  HiOutlineBell,
  HiOutlinePaintBrush,
  HiOutlineShieldCheck,
  HiOutlineGlobeAlt,
  HiOutlineKey,
  HiOutlineTrash,
  HiOutlineArrowRightOnRectangle,
  HiOutlineCheckCircle,
} from "react-icons/hi2";

type Tab = "profile" | "notifications" | "appearance" | "security" | "api";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "profile", label: "Profile", icon: HiOutlineUserCircle },
  { id: "notifications", label: "Notifications", icon: HiOutlineBell },
  { id: "appearance", label: "Appearance", icon: HiOutlinePaintBrush },
  { id: "security", label: "Security", icon: HiOutlineShieldCheck },
  { id: "api", label: "API Keys", icon: HiOutlineKey },
];

export default function SettingsPage() {
  const { userId } = useAuth();
  const [tab, setTab] = useState<Tab>("profile");
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState({
    name: "Beei User",
    email: "admin@beei.ai",
    company: "Swarm Analytics",
    timezone: "UTC-5 (Eastern)",
    language: "English",
  });
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    pushAlerts: true,
    weeklyDigest: true,
    mentionAlerts: false,
    slackForward: true,
    soundEnabled: false,
  });
  const [appearance, setAppearance] = useState({
    theme: "dark" as "dark" | "light" | "system",
    compactMode: false,
    animationsEnabled: true,
    fontSize: "default" as "small" | "default" | "large",
  });

  // Load settings from Appwrite
  useEffect(() => {
    fetch(`/api/settings?userId=${encodeURIComponent(userId)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data) {
          if (data.displayName || data.company) {
            setProfile((p) => ({
              ...p,
              name: data.displayName || p.name,
              company: data.company || p.company,
              timezone: data.timezone || p.timezone,
              language: data.language || p.language,
            }));
          }
          if (data.theme) setAppearance((a) => ({ ...a, theme: data.theme }));
          if (data.notifications) {
            try {
              const n = typeof data.notifications === "string" ? JSON.parse(data.notifications) : data.notifications;
              if (n.email !== undefined) setNotifications((prev) => ({ ...prev, emailAlerts: n.email, pushAlerts: n.push ?? prev.pushAlerts }));
            } catch {}
          }
        }
      })
      .catch(() => {});
  }, [userId]);

  function save() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    // Sync to Appwrite
    fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        displayName: profile.name,
        company: profile.company,
        timezone: profile.timezone,
        language: profile.language,
        theme: appearance.theme,
        notifications: JSON.stringify({
          email: notifications.emailAlerts,
          push: notifications.pushAlerts,
          digest: notifications.weeklyDigest ? "weekly" : "none",
        }),
      }),
    }).catch(() => {});
  }

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {/* Settings sidebar */}
      <div className="w-[200px] shrink-0 border-r border-zinc-800/40 py-6 px-3">
        <h1 className="text-lg font-bold text-zinc-100 flex items-center gap-2 px-3 mb-5">
          <HiOutlineCog6Tooth className="w-5 h-5 text-amber-400" />
          Settings
        </h1>
        <nav className="space-y-0.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-all ${
                  tab === t.id
                    ? "text-amber-400 bg-amber-500/10 border border-amber-500/15 font-medium"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-2xl px-8 py-8">
          {/* Save toast */}
          {saved && (
            <div className="fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 bg-emerald-500/15 border border-emerald-500/25 rounded-xl text-emerald-400 text-sm font-medium animate-fade-in">
              <HiOutlineCheckCircle className="w-4 h-4" />
              Settings saved
            </div>
          )}

          {/* Profile */}
          {tab === "profile" && (
            <div>
              <h2 className="text-base font-semibold text-zinc-100 mb-1">Profile</h2>
              <p className="text-xs text-zinc-500 mb-6">Manage your account details</p>

              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-xl font-bold">
                  {profile.name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">{profile.name}</p>
                  <p className="text-xs text-zinc-500">{profile.email}</p>
                  <button className="mt-1 text-[11px] text-amber-400 hover:text-amber-300">Change avatar</button>
                </div>
              </div>

              <div className="space-y-5">
                <Field label="Display Name" value={profile.name} onChange={(v) => setProfile({ ...profile, name: v })} />
                <Field label="Email" value={profile.email} onChange={(v) => setProfile({ ...profile, email: v })} />
                <Field label="Company" value={profile.company} onChange={(v) => setProfile({ ...profile, company: v })} />
                <Field label="Timezone" value={profile.timezone} onChange={(v) => setProfile({ ...profile, timezone: v })} />
                <Field label="Language" value={profile.language} onChange={(v) => setProfile({ ...profile, language: v })} />
              </div>

              <div className="flex items-center gap-3 mt-8 pt-6 border-t border-zinc-800/40">
                <button onClick={save} className="px-5 py-2 text-sm font-medium rounded-xl bg-amber-500/80 text-white hover:bg-amber-500 transition-colors">
                  Save Changes
                </button>
              </div>

              {/* Danger zone */}
              <div className="mt-10 pt-6 border-t border-zinc-800/40">
                <h3 className="text-sm font-semibold text-red-400 mb-3">Danger Zone</h3>
                <div className="flex items-center gap-3">
                  <button className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-400 border border-zinc-700/50 rounded-xl hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors">
                    <HiOutlineArrowRightOnRectangle className="w-4 h-4" />
                    Sign Out
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-red-400 border border-red-500/20 rounded-xl hover:bg-red-500/10 transition-colors">
                    <HiOutlineTrash className="w-4 h-4" />
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {tab === "notifications" && (
            <div>
              <h2 className="text-base font-semibold text-zinc-100 mb-1">Notifications</h2>
              <p className="text-xs text-zinc-500 mb-6">Configure how you receive alerts and updates</p>
              <div className="space-y-1">
                <Toggle label="Email Alerts" description="Receive critical alerts via email" checked={notifications.emailAlerts} onChange={(v) => setNotifications({ ...notifications, emailAlerts: v })} />
                <Toggle label="Push Notifications" description="Browser push notifications for real-time alerts" checked={notifications.pushAlerts} onChange={(v) => setNotifications({ ...notifications, pushAlerts: v })} />
                <Toggle label="Weekly Digest" description="Summary of activity and insights every Monday" checked={notifications.weeklyDigest} onChange={(v) => setNotifications({ ...notifications, weeklyDigest: v })} />
                <Toggle label="Mention Alerts" description="Notify when team members mention you" checked={notifications.mentionAlerts} onChange={(v) => setNotifications({ ...notifications, mentionAlerts: v })} />
                <Toggle label="Slack Forwarding" description="Forward alerts to connected Slack channels" checked={notifications.slackForward} onChange={(v) => setNotifications({ ...notifications, slackForward: v })} />
                <Toggle label="Sound Effects" description="Play sound for incoming notifications" checked={notifications.soundEnabled} onChange={(v) => setNotifications({ ...notifications, soundEnabled: v })} />
              </div>
              <button onClick={save} className="mt-6 px-5 py-2 text-sm font-medium rounded-xl bg-amber-500/80 text-white hover:bg-amber-500 transition-colors">
                Save
              </button>
            </div>
          )}

          {/* Appearance */}
          {tab === "appearance" && (
            <div>
              <h2 className="text-base font-semibold text-zinc-100 mb-1">Appearance</h2>
              <p className="text-xs text-zinc-500 mb-6">Customize the look and feel</p>

              <div className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-zinc-300 block mb-3">Theme</label>
                  <div className="flex items-center gap-3">
                    {(["dark", "light", "system"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setAppearance({ ...appearance, theme: t })}
                        className={`px-4 py-2 text-sm rounded-xl border capitalize transition-all ${
                          appearance.theme === t
                            ? "bg-amber-500/15 text-amber-400 border-amber-500/20"
                            : "text-zinc-400 border-zinc-700/40 hover:bg-zinc-800/50"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-zinc-300 block mb-3">Font Size</label>
                  <div className="flex items-center gap-3">
                    {(["small", "default", "large"] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setAppearance({ ...appearance, fontSize: s })}
                        className={`px-4 py-2 text-sm rounded-xl border capitalize transition-all ${
                          appearance.fontSize === s
                            ? "bg-amber-500/15 text-amber-400 border-amber-500/20"
                            : "text-zinc-400 border-zinc-700/40 hover:bg-zinc-800/50"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <Toggle label="Compact Mode" description="Reduce spacing and padding for denser UI" checked={appearance.compactMode} onChange={(v) => setAppearance({ ...appearance, compactMode: v })} />
                <Toggle label="Animations" description="Enable smooth transitions and effects" checked={appearance.animationsEnabled} onChange={(v) => setAppearance({ ...appearance, animationsEnabled: v })} />
              </div>
              <button onClick={save} className="mt-6 px-5 py-2 text-sm font-medium rounded-xl bg-amber-500/80 text-white hover:bg-amber-500 transition-colors">
                Save
              </button>
            </div>
          )}

          {/* Security */}
          {tab === "security" && (
            <div>
              <h2 className="text-base font-semibold text-zinc-100 mb-1">Security</h2>
              <p className="text-xs text-zinc-500 mb-6">Manage passwords and access controls</p>

              <div className="space-y-6">
                <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-zinc-200 mb-1">Password</h3>
                  <p className="text-xs text-zinc-500 mb-4">Last changed 30 days ago</p>
                  <button className="px-4 py-2 text-sm font-medium text-zinc-300 border border-zinc-700/50 rounded-xl hover:bg-zinc-800/50 transition-colors">
                    Change Password
                  </button>
                </div>

                <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-zinc-200 mb-1">Two-Factor Authentication</h3>
                  <p className="text-xs text-zinc-500 mb-4">Add an extra layer of security to your account</p>
                  <button className="px-4 py-2 text-sm font-medium text-emerald-400 border border-emerald-500/20 rounded-xl bg-emerald-500/5 hover:bg-emerald-500/15 transition-colors">
                    Enable 2FA
                  </button>
                </div>

                <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-zinc-200 mb-1">Active Sessions</h3>
                  <p className="text-xs text-zinc-500 mb-4">You are signed in on 1 device</p>
                  <div className="flex items-center gap-3 p-3 bg-zinc-800/40 rounded-lg">
                    <HiOutlineGlobeAlt className="w-5 h-5 text-zinc-400" />
                    <div className="flex-1">
                      <p className="text-sm text-zinc-200">Chrome · Windows</p>
                      <p className="text-[11px] text-zinc-600">Current session</p>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* API Keys */}
          {tab === "api" && (
            <div>
              <h2 className="text-base font-semibold text-zinc-100 mb-1">API Keys</h2>
              <p className="text-xs text-zinc-500 mb-6">Manage API keys for programmatic access</p>

              <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20 hover:bg-amber-500/25 transition-colors mb-6">
                <HiOutlineKey className="w-4 h-4" />
                Generate New Key
              </button>

              <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-zinc-800/40 text-[11px] font-semibold text-zinc-600 uppercase tracking-wider flex items-center gap-4">
                  <span className="flex-1">Key Name</span>
                  <span className="w-32">Created</span>
                  <span className="w-24">Last Used</span>
                  <span className="w-10" />
                </div>
                {[
                  { name: "Production Key", created: "Jan 15, 2026", lastUsed: "Today" },
                  { name: "Development Key", created: "Feb 20, 2026", lastUsed: "Yesterday" },
                  { name: "CI/CD Pipeline", created: "Mar 1, 2026", lastUsed: "3d ago" },
                ].map((key, i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-zinc-800/30 last:border-0 hover:bg-zinc-800/20 transition-colors">
                    <div className="flex-1 flex items-center gap-2.5">
                      <HiOutlineKey className="w-4 h-4 text-zinc-600" />
                      <span className="text-sm text-zinc-200">{key.name}</span>
                      <span className="text-[10px] text-zinc-600 font-mono">sk-...{Math.random().toString(36).slice(2, 6)}</span>
                    </div>
                    <span className="w-32 text-xs text-zinc-500">{key.created}</span>
                    <span className="w-24 text-xs text-zinc-500">{key.lastUsed}</span>
                    <button className="w-10 flex justify-center p-1.5 text-zinc-600 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors">
                      <HiOutlineTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Sub-components ── */

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-sm font-medium text-zinc-300 block mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 text-sm bg-zinc-800/60 border border-zinc-700/40 rounded-xl text-zinc-200 focus:outline-none focus:border-zinc-600 transition-colors"
      />
    </div>
  );
}

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-3 px-1">
      <div>
        <p className="text-sm font-medium text-zinc-200">{label}</p>
        <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5.5 rounded-full transition-colors ${checked ? "bg-amber-500" : "bg-zinc-700"}`}
        style={{ width: 40, height: 22 }}
      >
        <span
          className="absolute top-0.5 left-0.5 w-[18px] h-[18px] rounded-full bg-white shadow transition-transform"
          style={{ transform: checked ? "translateX(18px)" : "translateX(0)" }}
        />
      </button>
    </div>
  );
}
