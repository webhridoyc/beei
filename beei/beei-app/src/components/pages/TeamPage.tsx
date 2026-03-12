"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../AuthProvider";
import {
  HiOutlineUserGroup,
  HiOutlinePlus,
  HiOutlineEnvelope,
  HiOutlineEllipsisHorizontal,
  HiOutlineTrash,
  HiOutlinePencilSquare,
  HiOutlineShieldCheck,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";

type Role = "owner" | "admin" | "editor" | "viewer";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  lastActive: string;
  status: "online" | "offline";
}

const ROLE_COLORS: Record<Role, string> = {
  owner: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  admin: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  editor: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  viewer: "text-zinc-400 bg-zinc-800/50 border-zinc-700/40",
};

const INITIAL_MEMBERS: TeamMember[] = [
  { id: "1", name: "Beei User", email: "admin@beei.ai", role: "owner", avatar: "B", lastActive: "Now", status: "online" },
  { id: "2", name: "Sarah Chen", email: "sarah@beei.ai", role: "admin", avatar: "S", lastActive: "5m ago", status: "online" },
  { id: "3", name: "Marcus Reed", email: "marcus@beei.ai", role: "editor", avatar: "M", lastActive: "1h ago", status: "online" },
  { id: "4", name: "Aisha Patel", email: "aisha@beei.ai", role: "editor", avatar: "A", lastActive: "3h ago", status: "offline" },
  { id: "5", name: "James Miller", email: "james@beei.ai", role: "viewer", avatar: "J", lastActive: "1d ago", status: "offline" },
  { id: "6", name: "Yuki Tanaka", email: "yuki@beei.ai", role: "viewer", avatar: "Y", lastActive: "2d ago", status: "offline" },
];

const GRADIENT_COLORS = [
  "from-amber-500 to-orange-600",
  "from-purple-500 to-pink-600",
  "from-blue-500 to-cyan-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-red-600",
  "from-indigo-500 to-violet-600",
];

export default function TeamPage() {
  const { userId } = useAuth();
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("viewer");
  const [search, setSearch] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);

  // Load from Appwrite
  useEffect(() => {
    fetch(`/api/team?ownerId=${encodeURIComponent(userId)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((docs) => {
        if (docs && docs.length > 0) {
          setMembers(docs.map((d: Record<string, unknown>) => ({
            id: d.$id as string,
            name: (d.name as string) || "Unknown",
            email: d.email as string,
            role: (d.role as Role) || "viewer",
            avatar: (d.avatar as string) || "?",
            lastActive: d.lastActive ? new Date(d.lastActive as string).toLocaleDateString() : "Invited",
            status: (d.status as "online" | "offline") || "offline",
          })));
        }
      })
      .catch(() => {});
  }, [userId]);

  const filtered = members.filter(
    (m) => !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase())
  );

  function removeMember(id: string) {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    setMenuId(null);
    fetch(`/api/team/${id}`, { method: "DELETE" }).catch(() => {});
  }

  function handleInvite() {
    if (!inviteEmail.trim()) return;
    const newMember: TeamMember = {
      id: Date.now().toString(),
      name: inviteEmail.split("@")[0],
      email: inviteEmail,
      role: inviteRole,
      avatar: inviteEmail[0].toUpperCase(),
      lastActive: "Invited",
      status: "offline",
    };
    setMembers((prev) => [...prev, newMember]);
    // Save to Appwrite
    fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerId: userId, name: newMember.name, email: inviteEmail, role: inviteRole }),
    }).then((r) => r.ok ? r.json() : null).then((doc) => {
      if (doc?.$id) setMembers((prev) => prev.map((m) => m.id === newMember.id ? { ...m, id: doc.$id } : m));
    }).catch(() => {});
    setInviteEmail("");
    setShowInvite(false);
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2.5">
              <HiOutlineUserGroup className="w-5 h-5 text-amber-400" />
              Team Members
            </h1>
            <p className="text-sm text-zinc-500 mt-1">{members.length} members · {members.filter((m) => m.status === "online").length} online</p>
          </div>
          <button
            onClick={() => setShowInvite(!showInvite)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20 hover:bg-amber-500/25 transition-colors"
          >
            <HiOutlinePlus className="w-4 h-4" />
            Invite Member
          </button>
        </div>

        {/* Invite form */}
        {showInvite && (
          <div className="mb-6 bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-zinc-200 mb-3 flex items-center gap-2">
              <HiOutlineEnvelope className="w-4 h-4 text-zinc-400" />
              Send Invite
            </h3>
            <div className="flex items-center gap-3">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="email@example.com"
                className="flex-1 px-4 py-2.5 text-sm bg-zinc-800/60 border border-zinc-700/40 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Role)}
                className="px-3 py-2.5 text-sm bg-zinc-800/60 border border-zinc-700/40 rounded-xl text-zinc-300 focus:outline-none"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
              </select>
              <button
                onClick={handleInvite}
                className="px-5 py-2.5 text-sm font-medium rounded-xl bg-amber-500/80 text-white hover:bg-amber-500 transition-colors"
              >
                Send
              </button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative mb-4 max-w-xs">
          <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-zinc-900/60 border border-zinc-800/50 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
          />
        </div>

        {/* Role permissions info */}
        <div className="mb-6 flex items-center gap-4 px-1">
          {(["owner", "admin", "editor", "viewer"] as Role[]).map((r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className={`text-[9px] px-2 py-0.5 rounded-full border font-medium capitalize ${ROLE_COLORS[r]}`}>{r}</span>
            </div>
          ))}
        </div>

        {/* Members list */}
        <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 border-b border-zinc-800/40 text-[11px] font-semibold text-zinc-600 uppercase tracking-wider">
            <span>Member</span>
            <span className="w-20 text-center">Role</span>
            <span className="w-24 text-center">Last Active</span>
            <span className="w-10" />
          </div>
          <div className="divide-y divide-zinc-800/30">
            {filtered.map((member, idx) => (
              <div key={member.id} className="grid grid-cols-[1fr_auto_auto_auto] gap-4 items-center px-5 py-3.5 hover:bg-zinc-800/20 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${GRADIENT_COLORS[idx % GRADIENT_COLORS.length]} flex items-center justify-center text-white text-sm font-bold`}>
                      {member.avatar}
                    </div>
                    {member.status === "online" && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-zinc-900" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-200 truncate">{member.name}</p>
                    <p className="text-xs text-zinc-600 truncate">{member.email}</p>
                  </div>
                </div>
                <span className={`w-20 text-center text-[10px] px-2 py-0.5 rounded-full border font-medium capitalize ${ROLE_COLORS[member.role]}`}>
                  {member.role}
                </span>
                <span className="w-24 text-center text-xs text-zinc-500">{member.lastActive}</span>
                <div className="relative w-10 flex justify-center">
                  {member.role !== "owner" && (
                    <>
                      <button
                        onClick={() => setMenuId(menuId === member.id ? null : member.id)}
                        className="p-1.5 text-zinc-600 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors"
                      >
                        <HiOutlineEllipsisHorizontal className="w-4 h-4" />
                      </button>
                      {menuId === member.id && (
                        <div className="absolute right-0 top-full mt-1 z-50 w-36 bg-zinc-900 border border-zinc-700/60 rounded-xl shadow-xl shadow-black/30 py-1 animate-fade-in">
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors">
                            <HiOutlineShieldCheck className="w-3.5 h-3.5" />
                            Change Role
                          </button>
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors">
                            <HiOutlinePencilSquare className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <div className="mx-2 my-1 h-px bg-zinc-800" />
                          <button
                            onClick={() => removeMember(member.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                          >
                            <HiOutlineTrash className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
