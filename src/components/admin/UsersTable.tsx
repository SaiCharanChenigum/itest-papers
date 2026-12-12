"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
    Users,
    Search,
    ShieldBan,
    ShieldCheck,
    Mail,
    Phone,
    Calendar,
    Loader2,
    CheckCircle2,
    AlertCircle,
    X,
    Crown,
    CreditCard,
    Package,
    Unlock,
    MapPin,
} from "lucide-react";

export interface AdminUserRecord {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    role: string;
    isBlocked: boolean;
    createdAt: string;
    subscriptionCount: number;
    orderCount: number;
}

interface UserFullDetails {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    role: string;
    isBlocked: boolean;
    createdAt: string;
    classes?: number[];
    savedAddress?: {
        address: string;
        city: string;
        state: string;
        pincode: string;
    } | null;
    subscriptions: Array<{
        id: string;
        planName: string;
        planType: string;
        amount: number;
        startsAt: string;
        endsAt: string;
        isActive: boolean;
    }>;
    topicUnlocks: Array<{
        id: string;
        contentTitle: string;
        contentType: string;
        chapterTitle: string;
        subjectName: string;
        subjectClass: number;
        startsAt: string;
        endsAt: string;
    }>;
    payments: Array<{
        id: string;
        razorpayOrderId: string;
        razorpayPaymentId: string | null;
        amount: number;
        status: string;
        planName: string;
        planType: string;
        createdAt: string;
    }>;
    orders: Array<{
        id: string;
        orderNumber: string;
        status: string;
        totalAmount: number;
        deliveryFee: number;
        paymentMethod: string;
        address: string;
        city: string;
        state: string;
        pincode: string;
        createdAt: string;
        items: Array<{
            id: string;
            title: string | null;
            materialType: string | null;
            quantity: number;
            priceAt: number;
            chapter: { title: string } | null;
        }>;
    }>;
}

interface UsersTableProps {
    initialUsers: AdminUserRecord[];
    currentAdminId: string;
}

export default function UsersTable({ initialUsers, currentAdminId }: UsersTableProps) {
    const [users, setUsers] = useState<AdminUserRecord[]>(initialUsers);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "BLOCKED">("ALL");
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // User Details Modal State
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [selectedDetails, setSelectedDetails] = useState<UserFullDetails | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter((u) => {
            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && !u.isBlocked) ||
                (statusFilter === "BLOCKED" && u.isBlocked);

            const matchesQuery =
                !q ||
                (u.name?.toLowerCase().includes(q) ?? false) ||
                u.email.toLowerCase().includes(q) ||
                (u.phone?.toLowerCase().includes(q) ?? false);

            return matchesStatus && matchesQuery;
        });
    }, [users, searchQuery, statusFilter]);

    const handleOpenUserDetails = async (userId: string) => {
        setSelectedUserId(userId);
        setSelectedDetails(null);
        setLoadingDetails(true);
        try {
            const res = await fetch(`/api/admin/users/${userId}`);
            const data = await res.json();
            if (res.ok && data.user) {
                setSelectedDetails(data.user);
            }
        } catch {
            setFeedback({ type: "error", text: "Failed to load user details." });
            setSelectedUserId(null);
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleToggleBlock = async (user: AdminUserRecord) => {
        const nextBlocked = !user.isBlocked;
        setUpdatingId(user.id);
        setFeedback(null);

        try {
            const res = await fetch(`/api/admin/users/${user.id}/block`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isBlocked: nextBlocked }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Failed to update user status");
            }

            setUsers((prev) =>
                prev.map((u) => (u.id === user.id ? { ...u, isBlocked: nextBlocked } : u))
            );
            if (selectedDetails && selectedDetails.id === user.id) {
                setSelectedDetails({ ...selectedDetails, isBlocked: nextBlocked });
            }
            setFeedback({
                type: "success",
                text: nextBlocked
                    ? `${user.name || user.email} has been blocked from accessing the website.`
                    : `${user.name || user.email} has been unblocked and can access the website again.`,
            });
        } catch (err: any) {
            setFeedback({
                type: "error",
                text: err?.message || "Failed to update user status.",
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const blockedCount = users.filter((u) => u.isBlocked).length;

    return (
        <div className="space-y-4">
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                        <Users className="h-7 w-7 text-blue-600" /> Registered Users
                    </h2>
                    <p className="text-slate-500 mt-1 text-sm sm:text-base">
                        Click any user&apos;s name to view their plans, topic unlocks, transactions, and orders.
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                        {users.length} Total Users
                    </span>
                    {blockedCount > 0 && (
                        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                            {blockedCount} Blocked
                        </span>
                    )}
                </div>
            </div>

            {feedback && (
                <div
                    className={`p-3.5 rounded-xl text-sm flex items-center gap-2.5 ${
                        feedback.type === "success"
                            ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                            : "bg-red-50 text-red-900 border border-red-200"
                    }`}
                >
                    {feedback.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                </div>
            )}

            <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-xs space-y-4">
                {/* Search & Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by name, email, or phone..."
                            className="pl-9"
                        />
                    </div>

                    <div className="flex items-center gap-1.5">
                        {(["ALL", "ACTIVE", "BLOCKED"] as const).map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setStatusFilter(tab)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    statusFilter === tab
                                        ? "bg-slate-900 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {tab === "ALL" ? "All" : tab === "ACTIVE" ? "Active" : "Blocked"}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Empty state */}
                {filteredUsers.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-500">
                        No users found matching your filter.
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-3 px-3">User</th>
                                        <th className="py-3 px-3">Contact</th>
                                        <th className="py-3 px-3">Role</th>
                                        <th className="py-3 px-3">Joined</th>
                                        <th className="py-3 px-3">Status</th>
                                        <th className="py-3 px-3 text-right">Access Control</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredUsers.map((user) => {
                                        const isSelf = user.id === currentAdminId;
                                        return (
                                            <tr key={user.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenUserDetails(user.id)}
                                                        className="text-left group cursor-pointer"
                                                    >
                                                        <p className="font-semibold text-slate-900 group-hover:text-primary group-hover:underline transition-colors">
                                                            {user.name || "Unnamed User"}
                                                        </p>
                                                        <p className="text-xs text-slate-500">{user.email}</p>
                                                    </button>
                                                </td>
                                                <td className="py-3 px-3 text-xs text-slate-600">
                                                    {user.phone || <span className="text-slate-400 italic">No phone</span>}
                                                </td>
                                                <td className="py-3 px-3">
                                                    <span
                                                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                                            user.role === "ADMIN"
                                                                ? "bg-purple-100 text-purple-800"
                                                                : "bg-slate-100 text-slate-700"
                                                        }`}
                                                    >
                                                        {user.role}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-xs text-slate-500">
                                                    {new Date(user.createdAt).toLocaleDateString("en-IN", {
                                                        day: "numeric",
                                                        month: "short",
                                                        year: "numeric",
                                                    })}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {user.isBlocked ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                                                            Blocked
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                                                            Active
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    {isSelf ? (
                                                        <span className="text-xs text-slate-400 italic">Current Admin</span>
                                                    ) : (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={updatingId === user.id}
                                                            onClick={() => handleToggleBlock(user)}
                                                            className={`text-xs gap-1.5 ${
                                                                user.isBlocked
                                                                    ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                                                    : "border-red-300 text-red-700 hover:bg-red-50"
                                                            }`}
                                                        >
                                                            {updatingId === user.id ? (
                                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                            ) : user.isBlocked ? (
                                                                <>
                                                                    <ShieldCheck className="w-3.5 h-3.5" /> Unblock
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <ShieldBan className="w-3.5 h-3.5" /> Block
                                                                </>
                                                            )}
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-3">
                            {filteredUsers.map((user) => {
                                const isSelf = user.id === currentAdminId;
                                return (
                                    <div
                                        key={user.id}
                                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenUserDetails(user.id)}
                                                className="min-w-0 text-left cursor-pointer group"
                                            >
                                                <p className="font-bold text-sm text-slate-900 group-hover:text-primary group-hover:underline truncate">
                                                    {user.name || "Unnamed User"}
                                                </p>
                                                <p className="text-xs text-slate-500 flex items-center gap-1 truncate mt-0.5">
                                                    <Mail className="w-3 h-3 shrink-0" /> {user.email}
                                                </p>
                                                {user.phone && (
                                                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                                        <Phone className="w-3 h-3 shrink-0" /> {user.phone}
                                                    </p>
                                                )}
                                            </button>
                                            <span
                                                className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                                    user.isBlocked
                                                        ? "bg-red-100 text-red-700 border-red-200"
                                                        : "bg-emerald-100 text-emerald-700 border-emerald-200"
                                                }`}
                                            >
                                                {user.isBlocked ? "Blocked" : "Active"}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/70">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(user.createdAt).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </span>
                                            <span>{user.role}</span>
                                        </div>

                                        {!isSelf && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={updatingId === user.id}
                                                onClick={() => handleToggleBlock(user)}
                                                className={`w-full text-xs gap-1.5 ${
                                                    user.isBlocked
                                                        ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                                }`}
                                            >
                                                {updatingId === user.id ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : user.isBlocked ? (
                                                    <>
                                                        <ShieldCheck className="w-3.5 h-3.5" /> Unblock User
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShieldBan className="w-3.5 h-3.5" /> Block User
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </Card>

            {/* User Full Details Modal */}
            {selectedUserId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/70">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">
                                    {selectedDetails?.name || "User Details"}
                                </h3>
                                {selectedDetails && (
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {selectedDetails.email} · {selectedDetails.phone || "No phone"} · {selectedDetails.role}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedUserId(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-6 text-sm">
                            {loadingDetails || !selectedDetails ? (
                                <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
                                    <Loader2 className="w-5 h-5 animate-spin" /> Loading user records...
                                </div>
                            ) : (
                                <>
                                    {/* Profile Summary */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                        <div>
                                            <span className="text-slate-400 block">Status</span>
                                            <span className={`font-bold ${selectedDetails.isBlocked ? "text-red-600" : "text-emerald-600"}`}>
                                                {selectedDetails.isBlocked ? "Blocked" : "Active"}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-400 block">Joined</span>
                                            <span className="font-semibold text-slate-800">
                                                {new Date(selectedDetails.createdAt).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </span>
                                        </div>
                                        {selectedDetails.classes && selectedDetails.classes.length > 0 && (
                                            <div>
                                                <span className="text-slate-400 block">Class</span>
                                                <span className="font-semibold text-slate-800">
                                                    {selectedDetails.classes.map((c) => `Class ${c}`).join(", ")}
                                                </span>
                                            </div>
                                        )}
                                        <div className="col-span-2 sm:col-span-1">
                                            <span className="text-slate-400 block">User ID</span>
                                            <span className="font-mono text-[11px] text-slate-600 break-all">
                                                {selectedDetails.id}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Saved Address (only if user has one) */}
                                    {selectedDetails.savedAddress && (
                                        <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80 text-xs flex items-start gap-2.5">
                                            <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                                            <div>
                                                <span className="font-bold text-slate-900 block mb-0.5">Saved Delivery Address</span>
                                                <p className="text-slate-600">
                                                    {selectedDetails.savedAddress.address}, {selectedDetails.savedAddress.city},{" "}
                                                    {selectedDetails.savedAddress.state} - {selectedDetails.savedAddress.pincode}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Subscriptions */}
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                            <Crown className="w-4 h-4 text-amber-500" />
                                            Subscriptions ({selectedDetails.subscriptions.length})
                                        </h4>
                                        {selectedDetails.subscriptions.length === 0 ? (
                                            <p className="text-xs text-slate-400">No subscriptions.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {selectedDetails.subscriptions.map((sub) => {
                                                    const active = sub.isActive && new Date(sub.endsAt) > new Date();
                                                    return (
                                                        <div key={sub.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                                            <div>
                                                                <p className="font-bold text-slate-800">{sub.planName}</p>
                                                                <p className="text-slate-500">
                                                                    {new Date(sub.startsAt).toLocaleDateString("en-IN")} – {new Date(sub.endsAt).toLocaleDateString("en-IN")}
                                                                </p>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="font-bold text-slate-900 block">₹{sub.amount}</span>
                                                                <span className={`text-[10px] font-bold ${active ? "text-emerald-600" : "text-slate-400"}`}>
                                                                    {active ? "Active" : "Expired"}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Single Topic Unlocks */}
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                            <Unlock className="w-4 h-4 text-amber-600" />
                                            Single Topics Unlocked ({selectedDetails.topicUnlocks.length})
                                        </h4>
                                        {selectedDetails.topicUnlocks.length === 0 ? (
                                            <p className="text-xs text-slate-400">No individual topics unlocked.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {selectedDetails.topicUnlocks.map((tu) => (
                                                    <div key={tu.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                                        <div>
                                                            <p className="font-bold text-slate-800">
                                                                {tu.chapterTitle} — {tu.contentTitle}
                                                            </p>
                                                            <p className="text-slate-500">
                                                                Class {tu.subjectClass} {tu.subjectName}
                                                            </p>
                                                        </div>
                                                        <span className="text-slate-500 shrink-0">
                                                            Valid until {new Date(tu.endsAt).toLocaleDateString("en-IN")}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Transactions */}
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                            <CreditCard className="w-4 h-4 text-indigo-600" />
                                            Payment Transactions ({selectedDetails.payments.length})
                                        </h4>
                                        {selectedDetails.payments.length === 0 ? (
                                            <p className="text-xs text-slate-400">No payment transactions.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {selectedDetails.payments.map((pay) => (
                                                    <div key={pay.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                                        <div className="min-w-0">
                                                            <p className="font-bold text-slate-800 truncate">{pay.planName}</p>
                                                            <p className="text-[11px] font-mono text-slate-500 truncate">
                                                                {pay.razorpayPaymentId || pay.razorpayOrderId}
                                                            </p>
                                                            <p className="text-slate-400">
                                                                {new Date(pay.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                                            </p>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <span className="font-bold text-slate-900 block">₹{pay.amount}</span>
                                                            <span
                                                                className={`text-[10px] font-bold uppercase ${
                                                                    pay.status === "SUCCESS"
                                                                        ? "text-emerald-600"
                                                                        : pay.status === "FAILED"
                                                                            ? "text-red-600"
                                                                            : "text-amber-600"
                                                                }`}
                                                            >
                                                                {pay.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Physical Delivery Orders */}
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                            <Package className="w-4 h-4 text-teal-600" />
                                            Delivery Orders ({selectedDetails.orders.length})
                                        </h4>
                                        {selectedDetails.orders.length === 0 ? (
                                            <p className="text-xs text-slate-400">No physical delivery orders.</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {selectedDetails.orders.map((ord) => (
                                                    <div key={ord.id} className="p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                                                        <div className="flex items-center justify-between">
                                                            <span className="font-bold text-slate-800">#{ord.orderNumber}</span>
                                                            <span className="font-bold text-slate-900">
                                                                ₹{ord.totalAmount} · {ord.status} ({ord.paymentMethod})
                                                            </span>
                                                        </div>
                                                        <p className="text-slate-500">
                                                            {ord.address}, {ord.city}, {ord.state} - {ord.pincode}
                                                        </p>
                                                        <ul className="text-slate-600 list-disc list-inside">
                                                            {ord.items.map((it) => (
                                                                <li key={it.id}>
                                                                    {it.title || it.chapter?.title || "Study Material"} × {it.quantity} (₹{it.priceAt})
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
