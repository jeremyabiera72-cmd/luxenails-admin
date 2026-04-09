import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  Calendar, 
  Clock, 
  Users, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  Search,
  Filter,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
  Clock3,
  XCircle,
  AlertCircle,
  Plus,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User 
} from "firebase/auth";
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  updateDoc, 
  deleteDoc, 
  setDoc, 
  Timestamp,
  getDoc,
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { format, startOfToday, endOfToday, isSameDay, parseISO, addDays, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from "recharts";

import { auth, db } from "./firebase";
import { cn } from "./lib/utils";
import { Booking, Availability, BookingStatus, Service, TimeSlot } from "./types";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}

const handleFirestoreError = (error: any, operationType: OperationType, path: string | null) => {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // You can also show a toast or alert here if needed
};

const getBookingDate = (booking: Booking): Date => {
  if (booking.createdAt && typeof booking.createdAt === 'object' && 'toDate' in booking.createdAt) {
    return booking.createdAt.toDate();
  }
  if (booking.date && booking.time) {
    try {
      return new Date(`${booking.date} ${booking.time}`);
    } catch (e) {
      return new Date();
    }
  }
  return new Date();
};

// --- Components ---

const Sidebar = ({ isOpen, setIsOpen }: { isOpen: boolean, setIsOpen: (o: boolean) => void }) => {
  const location = useLocation();
  
  const navItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Bookings", path: "/bookings", icon: Users },
    { name: "Availability", path: "/availability", icon: Clock },
    { name: "Services", path: "/services", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: isOpen ? 0 : -280 }}
        className={cn(
          "fixed top-0 left-0 bottom-0 w-[280px] bg-white border-r border-gray-100 z-50 transition-all duration-300 lg:translate-x-0",
          !isOpen && "lg:w-[80px]"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-20 flex items-center px-6 border-b border-gray-50">
            <img 
              src="https://i.ibb.co/XZKyBTNT/Chat-GPT-Image-Apr-4-2026-10-03-57-PM.png"
              alt="LuxeNails Logo"
              className="w-10 h-10 rounded-full object-cover shadow-lg shadow-pink-100"
              referrerPolicy="no-referrer"
            />
            {isOpen && (
              <motion.span 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="ml-3 font-bold text-xl text-gray-800 tracking-tight"
              >
                Luxe<span className="text-pink-500">Nails</span>
              </motion.span>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-6 px-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={cn(
                    "flex items-center px-3 py-3 rounded-xl transition-all duration-200 group relative",
                    isActive 
                      ? "bg-pink-50 text-pink-600 shadow-sm" 
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <item.icon className={cn("w-5 h-5 min-w-[20px]", isActive ? "text-pink-600" : "text-gray-400 group-hover:text-gray-600")} />
                  {isOpen && (
                    <motion.span 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="ml-3 font-medium"
                    >
                      {item.name}
                    </motion.span>
                  )}
                  {isActive && !isOpen && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-pink-500 rounded-r-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="p-4 border-t border-gray-50">
            <button 
              onClick={() => signOut(auth)}
              className={cn(
                "flex items-center w-full px-3 py-3 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all duration-200 group",
                !isOpen && "justify-center"
              )}
            >
              <LogOut className="w-5 h-5" />
              {isOpen && <span className="ml-3 font-medium">Logout</span>}
            </button>
          </div>
        </div>
      </motion.aside>
    </>
  );
};

const Topbar = ({ user, toggleSidebar }: { user: User | null, toggleSidebar: () => void }) => {
  return (
    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-30 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className="p-2 hover:bg-gray-100 rounded-lg lg:hidden"
        >
          <Menu className="w-6 h-6 text-gray-600" />
        </button>
        <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 w-64">
          <Search className="w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search bookings..." 
            className="bg-transparent border-none outline-none text-sm w-full text-gray-600 placeholder:text-gray-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden md:flex flex-col items-end">
          <p className="text-sm font-semibold text-gray-900">{user?.displayName || "Admin"}</p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            <p className="text-[10px] font-bold text-green-600 uppercase tracking-wider">Connected</p>
          </div>
        </div>
        <div className="flex items-center gap-3 pl-4 border-l border-gray-100">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-gray-900">{user?.displayName || "Admin"}</p>
            <p className="text-xs text-gray-500">Salon Manager</p>
          </div>
          <img 
            src={user?.photoURL || "https://ui-avatars.com/api/?name=Admin&background=f472b6&color=fff"} 
            alt="Profile" 
            className="w-10 h-10 rounded-xl object-cover border-2 border-pink-100 shadow-sm"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </header>
  );
};

const StatCard = ({ title, value, icon: Icon, color, trend }: { title: string, value: string | number, icon: any, color: string, trend?: string }) => (
  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
        {trend && (
          <p className="mt-2 text-xs font-medium text-green-600 flex items-center">
            <ChevronRight className="w-3 h-3 rotate-[-90deg]" />
            {trend} <span className="text-gray-400 ml-1">vs last week</span>
          </p>
        )}
      </div>
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }: { status: BookingStatus }) => {
  const config = {
    pending: { bg: "bg-amber-50", text: "text-amber-600", icon: Clock3, label: "Pending" },
    confirmed: { bg: "bg-blue-50", text: "text-blue-600", icon: CheckCircle2, label: "Confirmed" },
    completed: { bg: "bg-green-50", text: "text-green-600", icon: CheckCircle2, label: "Completed" },
    cancelled: { bg: "bg-red-50", text: "text-red-600", icon: XCircle, label: "Cancelled" },
  };

  const { bg, text, icon: Icon, label } = config[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium", bg, text)}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// --- Pages ---

const Dashboard = ({ bookings, services, availability, reserveSlot }: { 
  bookings: Booking[], 
  services: Service[], 
  availability: Availability[], 
  reserveSlot: (date: string, time: string) => Promise<void> 
}) => {
  const [isBooking, setIsBooking] = useState(false);
  const [newBooking, setNewBooking] = useState({
    fullName: "",
    contactNumber: "",
    email: "",
    service: "",
    date: format(new Date(), "yyyy-MM-dd"),
    time: "",
    notes: ""
  });

  const handleCreateBooking = async () => {
    if (!newBooking.fullName || !newBooking.service || !newBooking.date || !newBooking.time) return;
    try {
      const selectedService = services.find(s => s.name === newBooking.service);
      await addDoc(collection(db, "bookings"), {
        ...newBooking,
        price: selectedService?.price || 0,
        currency: selectedService?.currency || "PHP",
        status: "pending",
        createdAt: serverTimestamp()
      });
      await reserveSlot(newBooking.date, newBooking.time);
      setIsBooking(false);
      setNewBooking({
        fullName: "",
        contactNumber: "",
        email: "",
        service: "",
        date: format(new Date(), "yyyy-MM-dd"),
        time: "",
        notes: ""
      });
    } catch (err) {
      console.error("Error creating booking:", err);
    }
  };

  const seedData = async () => {
    const mockBookings = [
      { fullName: "Emma Wilson", contactNumber: "555-0101", email: "emma@example.com", facebook: "@emma_nails", service: "Gel Manicure", price: 35, currency: "USD", date: format(new Date(), "yyyy-MM-dd"), time: "09:00 AM", status: "confirmed", notes: "Prefers almond shape.", createdAt: serverTimestamp() },
      { fullName: "Sophia Rodriguez", contactNumber: "555-0102", email: "sophia@example.com", instagram: "@sophia_r", service: "Acrylic Full Set", price: 55, currency: "USD", date: format(addDays(new Date(), 1), "yyyy-MM-dd"), time: "10:30 AM", status: "pending", notes: "Birthday nails!", createdAt: serverTimestamp() },
      { fullName: "Olivia Chen", contactNumber: "555-0103", email: "olivia@example.com", facebook: "@ochen", service: "Pedicure Deluxe", price: 45, currency: "USD", date: format(addDays(new Date(), 2), "yyyy-MM-dd"), time: "01:00 PM", status: "confirmed", notes: "", createdAt: serverTimestamp() },
      { fullName: "Isabella Garcia", contactNumber: "555-0104", email: "isabella@example.com", instagram: "@isabella_g", service: "Nail Art", price: 25, currency: "USD", date: format(new Date(), "yyyy-MM-dd"), time: "03:00 PM", status: "pending", notes: "Wants floral design.", createdAt: serverTimestamp() },
    ];

    const mockServices = [
      { name: "Gel Manicure", price: 35, currency: "USD", duration: "45 mins", description: "Long-lasting gel polish with cuticle care.", isActive: true },
      { name: "Acrylic Full Set", price: 55, currency: "USD", duration: "90 mins", description: "Full set of acrylic extensions with choice of shape.", isActive: true },
      { name: "Pedicure Deluxe", price: 45, currency: "USD", duration: "60 mins", description: "Relaxing foot soak, scrub, and massage with polish.", isActive: true },
    ];

    try {
      for (const b of mockBookings) {
        await addDoc(collection(db, "bookings"), b);
      }
      for (const s of mockServices) {
        await addDoc(collection(db, "services"), s);
      }
      alert("Mock data seeded successfully!");
    } catch (err) {
      console.error("Error seeding data:", err);
    }
  };

  const today = startOfToday();
  const todayBookings = bookings.filter(b => isSameDay(getBookingDate(b), today));
  const pendingRequests = bookings.filter(b => b.status === "pending");
  
  // Chart Data
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const date = addDays(startOfWeek(new Date()), i);
    return {
      name: format(date, "EEE"),
      count: bookings.filter(b => isSameDay(getBookingDate(b), date)).length,
    };
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-gray-500">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-3">
          {bookings.length === 0 && (
            <button 
              onClick={seedData}
              className="text-xs font-medium text-gray-400 hover:text-pink-500 transition-colors"
            >
              Seed Demo Data
            </button>
          )}
          <button 
            onClick={() => setIsBooking(true)}
            className="flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-pink-200"
          >
            <Plus className="w-5 h-5" />
            New Booking
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isBooking && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBooking(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-pink-50/30">
                <h3 className="text-xl font-bold text-gray-900">New Booking</h3>
                <button 
                  onClick={() => setIsBooking(false)}
                  className="p-2 hover:bg-white rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-8 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Customer Name</label>
                  <input 
                    type="text" 
                    value={newBooking.fullName}
                    onChange={(e) => setNewBooking({ ...newBooking, fullName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                    placeholder="Full Name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Contact Number</label>
                    <input 
                      type="text" 
                      value={newBooking.contactNumber}
                      onChange={(e) => setNewBooking({ ...newBooking, contactNumber: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                      placeholder="Phone"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email</label>
                    <input 
                      type="email" 
                      value={newBooking.email}
                      onChange={(e) => setNewBooking({ ...newBooking, email: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                      placeholder="Email"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Service</label>
                  <select
                    value={newBooking.service}
                    onChange={(e) => setNewBooking({ ...newBooking, service: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all text-sm"
                  >
                    <option value="">Select Service</option>
                    {services.filter(s => s.isActive).map(s => (
                      <option key={s.id} value={s.name}>{s.name} - {CURRENCIES.find(c => c.code === s.currency)?.symbol}{s.price}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Date</label>
                    <input 
                      type="date" 
                      value={newBooking.date}
                      onChange={(e) => setNewBooking({ ...newBooking, date: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Time</label>
                    <select
                      value={newBooking.time}
                      onChange={(e) => setNewBooking({ ...newBooking, time: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all text-sm"
                    >
                      <option value="">Select Time</option>
                      {(availability.find(a => a.date === newBooking.date)?.slots || []).map(s => {
                        const time = typeof s === 'string' ? s : s.time;
                        const isAvailable = typeof s === 'string' ? true : s.isAvailable;
                        return (
                          <option key={time} value={time} disabled={!isAvailable}>
                            {time} {!isAvailable ? "(Full)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notes</label>
                  <textarea 
                    value={newBooking.notes}
                    onChange={(e) => setNewBooking({ ...newBooking, notes: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all h-20 resize-none"
                    placeholder="Any special requests..."
                  />
                </div>
                <button 
                  onClick={handleCreateBooking}
                  className="w-full bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-pink-100 mt-4"
                >
                  Confirm Booking
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Bookings" value={bookings.length} icon={Users} color="bg-blue-500" trend="+12%" />
        <StatCard title="Today's Appointments" value={todayBookings.length} icon={Calendar} color="bg-pink-500" trend="+5%" />
        <StatCard title="Pending Requests" value={pendingRequests.length} icon={Clock3} color="bg-amber-500" />
        <StatCard title="Available Slots" value="14" icon={Clock} color="bg-green-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Bookings Trend</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {last7Days.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#f472b6' : '#f3f4f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Recent Activity</h3>
          <div className="space-y-6">
            {bookings.slice(0, 5).map((booking) => (
              <div key={booking.id} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-pink-50 flex items-center justify-center text-pink-500 font-bold">
                  {booking.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{booking.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {booking.service}
                    {booking.price && (
                      <span className="ml-2 text-pink-500 font-medium">
                        {CURRENCIES.find(c => c.code === booking.currency)?.symbol || "₱"}{booking.price}
                      </span>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-gray-900">
                    {(() => {
                      try {
                        const date = getBookingDate(booking);
                        return format(date, "h:mm a");
                      } catch (e) {
                        return "Invalid Date";
                      }
                    })()}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {(() => {
                      try {
                        const date = getBookingDate(booking);
                        return format(date, "MMM d");
                      } catch (e) {
                        return "";
                      }
                    })()}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/bookings" className="mt-6 block text-center text-sm font-medium text-pink-500 hover:text-pink-600">
            View all bookings
          </Link>
        </div>
      </div>
    </div>
  );
};

const BookingsPage = ({ bookings, reserveSlot, releaseSlot }: { 
  bookings: Booking[], 
  reserveSlot: (date: string, time: string) => Promise<void>, 
  releaseSlot: (date: string, time: string) => Promise<void> 
}) => {
  const [filter, setFilter] = useState<BookingStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const filteredBookings = bookings.filter(b => {
    const matchesStatus = filter === "all" || b.status === filter;
    const matchesSearch = b.fullName.toLowerCase().includes(search.toLowerCase()) || 
                         b.service.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const updateStatus = async (id: string, status: BookingStatus) => {
    try {
      const booking = bookings.find(b => b.id === id);
      await updateDoc(doc(db, "bookings", id), { status });
      
      // If status changes to cancelled or completed, free up the slot
      if ((status === "cancelled" || status === "completed") && booking) {
        await releaseSlot(booking.date, booking.time);
      }
      
      setSelectedBooking(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  const deleteBooking = async (id: string) => {
    try {
      const booking = bookings.find(b => b.id === id);
      await deleteDoc(doc(db, "bookings", id));
      
      // Free up the slot on deletion
      if (booking) {
        await releaseSlot(booking.date, booking.time);
      }
      
      setIsDeleting(null);
      setSelectedBooking(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bookings/${id}`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings Management</h1>
          <p className="text-gray-500">Manage and track all customer appointments.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name or service..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none text-sm w-full text-gray-600"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
            {["all", "pending", "confirmed", "completed", "cancelled"].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s as any)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
                  filter === s 
                    ? "bg-pink-500 text-white shadow-md shadow-pink-100" 
                    : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                )}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Service</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date & Time</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredBookings.map((booking) => (
                <tr 
                  key={booking.id} 
                  className="hover:bg-gray-50/50 transition-colors cursor-pointer group"
                  onClick={() => setSelectedBooking(booking)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center text-pink-500 font-bold">
                        {booking.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{booking.fullName}</p>
                        <p className="text-xs text-gray-500">{booking.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700 font-medium">{booking.service}</p>
                    {booking.price && (
                      <p className="text-xs text-pink-500 font-bold">
                        {CURRENCIES.find(c => c.code === booking.currency)?.symbol || "₱"}{booking.price}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-900 font-medium">
                      {(() => {
                        try {
                          const date = getBookingDate(booking);
                          return format(date, "MMM d, yyyy");
                        } catch (e) {
                          return "Invalid Date";
                        }
                      })()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(() => {
                        try {
                          const date = getBookingDate(booking);
                          return format(date, "h:mm a");
                        } catch (e) {
                          return "";
                        }
                      })()}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={booking.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 hover:bg-white rounded-lg text-gray-400 hover:text-gray-600 transition-all">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredBookings.length === 0 && (
            <div className="py-20 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-500 font-medium">No bookings found</p>
            </div>
          )}
        </div>
      </div>

      {/* Booking Detail Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-pink-50/30">
                <h3 className="text-xl font-bold text-gray-900">Booking Details</h3>
                <button 
                  onClick={() => setSelectedBooking(null)}
                  className="p-2 hover:bg-white rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-pink-500 flex items-center justify-center text-white text-2xl font-bold">
                    {selectedBooking.fullName.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">{selectedBooking.fullName}</h4>
                    <div className="flex items-center gap-2">
                      <p className="text-gray-500">{selectedBooking.service}</p>
                      {selectedBooking.price && (
                        <span className="px-2 py-0.5 bg-pink-50 text-pink-600 rounded-lg text-xs font-bold">
                          {CURRENCIES.find(c => c.code === selectedBooking.currency)?.symbol || "₱"}{selectedBooking.price}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Contact</p>
                    <p className="text-sm font-medium text-gray-900">{selectedBooking.contactNumber}</p>
                    <p className="text-sm text-gray-500">{selectedBooking.email}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Social Media</p>
                    <div className="space-y-1">
                      {selectedBooking.facebook && <p className="text-sm text-gray-900 font-medium">FB: {selectedBooking.facebook}</p>}
                      {selectedBooking.instagram && <p className="text-sm text-gray-900 font-medium">IG: {selectedBooking.instagram}</p>}
                      {!selectedBooking.facebook && !selectedBooking.instagram && <p className="text-sm text-gray-500">N/A</p>}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Date & Time</p>
                    <p className="text-sm font-medium text-gray-900">
                      {(() => {
                        try {
                          const date = getBookingDate(selectedBooking);
                          return format(date, "EEEE, MMM d");
                        } catch (e) {
                          return "Invalid Date";
                        }
                      })()}
                    </p>
                    <p className="text-sm text-gray-500">
                      {(() => {
                        try {
                          const date = getBookingDate(selectedBooking);
                          return format(date, "h:mm a");
                        } catch (e) {
                          return "";
                        }
                      })()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Status</p>
                    <StatusBadge status={selectedBooking.status} />
                  </div>
                </div>

                {selectedBooking.notes && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Notes</p>
                    <div className="p-3 bg-gray-50 rounded-xl text-sm text-gray-600 italic">
                      "{selectedBooking.notes}"
                    </div>
                  </div>
                )}

                <div className="pt-6 border-t border-gray-100 flex flex-wrap gap-3">
                  <button 
                    onClick={() => updateStatus(selectedBooking.id, "confirmed")}
                    className="flex-1 min-w-[120px] bg-blue-500 hover:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-bold transition-all"
                  >
                    Confirm
                  </button>
                  <button 
                    onClick={() => updateStatus(selectedBooking.id, "completed")}
                    className="flex-1 min-w-[120px] bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-xl text-sm font-bold transition-all"
                  >
                    Complete
                  </button>
                  <button 
                    onClick={() => updateStatus(selectedBooking.id, "cancelled")}
                    className="flex-1 min-w-[120px] bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => setIsDeleting(selectedBooking.id)}
                    className="w-full bg-red-50 hover:bg-red-100 text-red-600 py-2.5 rounded-xl text-sm font-bold transition-all"
                  >
                    Delete Booking
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleting && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleting(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Are you sure?</h3>
              <p className="text-gray-500 mb-8">
                This action cannot be undone. This booking will be permanently removed from your records.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleting(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => deleteBooking(isDeleting)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-red-200"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const COMMON_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM",
  "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM",
  "06:00 PM"
];

const AvailabilityPage = ({ availability }: { availability: Availability[] }) => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [newSlot, setNewSlot] = useState("");
  const [isDeletingDate, setIsDeletingDate] = useState<string | null>(null);
  
  const currentDay = availability.find(a => a.date === selectedDate) || {
    date: selectedDate,
    slots: ["09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"],
    isClosed: false
  };

  const getSlotTime = (slot: string | TimeSlot): string => {
    return typeof slot === 'string' ? slot : slot.time;
  };

  const getSlotData = (slot: string | TimeSlot): TimeSlot => {
    if (typeof slot === 'object') return slot;
    return {
      time: slot,
      isAvailable: true,
      isBooked: false,
      capacity: 1,
      currentBookings: 0
    };
  };

  const toggleSlot = async (slotTime: string) => {
    try {
      let updatedSlots;
      const slotExists = currentDay.slots.some(s => getSlotTime(s) === slotTime);
      
      if (slotExists) {
        updatedSlots = currentDay.slots.filter(s => getSlotTime(s) !== slotTime);
      } else {
        const newSlotData: TimeSlot = {
          time: slotTime,
          isAvailable: true,
          isBooked: false,
          capacity: 1,
          currentBookings: 0
        };
        updatedSlots = [...currentDay.slots, newSlotData].sort((a, b) => {
          const timeA = new Date(`2000/01/01 ${getSlotTime(a)}`).getTime();
          const timeB = new Date(`2000/01/01 ${getSlotTime(b)}`).getTime();
          return timeA - timeB;
        });
      }
      await setDoc(doc(db, "availability", selectedDate), {
        ...currentDay,
        slots: updatedSlots
      });
    } catch (err) {
      console.error("Error toggling slot:", err);
    }
  };

  const updateSlotCapacity = async (slotTime: string, newCapacity: number) => {
    try {
      const docRef = doc(db, "availability", selectedDate);
      const docSnap = await getDoc(docRef);
      
      let slots = currentDay.slots;
      let dayData = currentDay;
      
      if (docSnap.exists()) {
        const data = docSnap.data() as Availability;
        slots = data.slots;
        dayData = data;
      }

      const updatedSlots = slots.map(s => {
        if (getSlotTime(s) === slotTime) {
          const data = getSlotData(s);
          const capacity = Math.max(1, newCapacity);
          return { 
            ...data, 
            capacity, 
            isAvailable: capacity > data.currentBookings,
            isBooked: data.currentBookings > 0
          };
        }
        return s;
      });

      await setDoc(docRef, {
        ...dayData,
        slots: updatedSlots
      });
    } catch (err) {
      console.error("Error updating capacity:", err);
    }
  };

  const toggleClosed = async () => {
    try {
      await setDoc(doc(db, "availability", selectedDate), {
        ...currentDay,
        isClosed: !currentDay.isClosed
      });
    } catch (err) {
      console.error("Error toggling closed:", err);
    }
  };

  const addSlot = async () => {
    if (!newSlot) return;
    try {
      const newSlotData: TimeSlot = {
        time: newSlot,
        isAvailable: true,
        isBooked: false,
        capacity: 1,
        currentBookings: 0
      };
      const updatedSlots = [...currentDay.slots, newSlotData].sort((a, b) => {
        const timeA = new Date(`2000/01/01 ${getSlotTime(a)}`).getTime();
        const timeB = new Date(`2000/01/01 ${getSlotTime(b)}`).getTime();
        return timeA - timeB;
      });
      await setDoc(doc(db, "availability", selectedDate), {
        ...currentDay,
        slots: updatedSlots
      });
      setNewSlot("");
    } catch (err) {
      console.error("Error adding slot:", err);
    }
  };

  const removeSlot = async (slotTime: string) => {
    try {
      const updatedSlots = currentDay.slots.filter(s => getSlotTime(s) !== slotTime);
      await setDoc(doc(db, "availability", selectedDate), {
        ...currentDay,
        slots: updatedSlots
      });
    } catch (err) {
      console.error("Error removing slot:", err);
    }
  };

  const deleteAvailabilityDate = async (date: string) => {
    try {
      await deleteDoc(doc(db, "availability", date));
      setIsDeletingDate(null);
      if (selectedDate === date) {
        setSelectedDate(format(new Date(), "yyyy-MM-dd"));
      }
    } catch (err) {
      console.error("Error deleting availability date:", err);
    }
  };

  // Calendar logic
  const monthStart = startOfWeek(parseISO(selectedDate));
  const calendarDays = Array.from({ length: 14 }).map((_, i) => addDays(monthStart, i));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Availability Management</h1>
          <p className="text-gray-500">Set your working hours and manage closed dates.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar Sidebar */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-pink-500" />
            Select Date
          </h3>
          <div className="grid grid-cols-7 gap-2">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <div key={`${d}-${i}`} className="text-center text-[10px] font-bold text-gray-400 py-2">{d}</div>
            ))}
            {calendarDays.map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const isSelected = selectedDate === dateStr;
              const isToday = isSameDay(day, new Date());
              const dayData = availability.find(a => a.date === dateStr);
              const isClosed = dayData?.isClosed;

              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={cn(
                    "h-10 rounded-xl flex flex-col items-center justify-center transition-all relative",
                    isSelected 
                      ? "bg-pink-500 text-white shadow-lg shadow-pink-200" 
                      : "hover:bg-gray-50 text-gray-700",
                    isToday && !isSelected && "border border-pink-200 text-pink-500"
                  )}
                >
                  <span className="text-sm font-semibold">{format(day, "d")}</span>
                  {isClosed && (
                    <div className={cn("absolute bottom-1 w-1 h-1 rounded-full", isSelected ? "bg-white" : "bg-red-400")} />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-8 p-4 bg-pink-50 rounded-2xl">
            <p className="text-xs text-pink-700 font-medium leading-relaxed">
              Tip: Changes made here reflect instantly on the customer booking page.
            </p>
          </div>
        </div>

        {/* Slots Manager */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{format(parseISO(selectedDate), "EEEE, MMMM d")}</h3>
              <p className="text-gray-500">Manage time slots for this day</p>
            </div>
            <button
              onClick={toggleClosed}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-bold transition-all border-2",
                currentDay.isClosed 
                  ? "bg-red-50 border-red-100 text-red-600" 
                  : "bg-green-50 border-green-100 text-green-600"
              )}
            >
              {currentDay.isClosed ? "Salon Closed" : "Salon Open"}
            </button>
          </div>

          {!currentDay.isClosed ? (
            <div className="space-y-10">
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Quick Select Slots</p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_SLOTS.map((slot) => {
                    const isSelected = currentDay.slots.some(s => getSlotTime(s) === slot);
                    return (
                      <button
                        key={slot}
                        onClick={() => toggleSlot(slot)}
                        className={cn(
                          "px-3 py-2 rounded-lg text-xs font-bold transition-all border",
                          isSelected 
                            ? "bg-pink-500 border-pink-500 text-white shadow-sm" 
                            : "bg-white border-gray-200 text-gray-500 hover:border-pink-200 hover:text-pink-500"
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Current Active Slots</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentDay.slots.map((slot) => {
                    const data = getSlotData(slot);
                    const slotTime = data.time;
                    return (
                      <div 
                        key={slotTime}
                        className="group flex flex-col gap-3 p-4 bg-pink-50/30 rounded-xl border border-pink-100 hover:border-pink-200 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-pink-700">{slotTime}</span>
                          <button 
                            onClick={() => removeSlot(slotTime)}
                            className="p-1 hover:bg-red-100 rounded-lg text-red-500 transition-all"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-2 border-t border-pink-100/50">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Capacity</span>
                            <div className="flex items-center gap-2 mt-1">
                              <button 
                                onClick={() => updateSlotCapacity(slotTime, data.capacity - 1)}
                                className="w-6 h-6 flex items-center justify-center bg-white border border-pink-200 rounded-md text-pink-500 hover:bg-pink-50 transition-colors"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold text-gray-700 w-4 text-center">{data.capacity}</span>
                              <button 
                                onClick={() => updateSlotCapacity(slotTime, data.capacity + 1)}
                                className="w-6 h-6 flex items-center justify-center bg-white border border-pink-200 rounded-md text-pink-500 hover:bg-pink-50 transition-colors"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Booked</span>
                            <p className="text-xs font-bold text-pink-600 mt-1">{data.currentBookings} / {data.capacity}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center gap-2 px-2 py-1 bg-white rounded-xl border-2 border-dashed border-gray-200 focus-within:border-pink-300 transition-all">
                    <input 
                      type="text" 
                      placeholder="Custom Time"
                      value={newSlot}
                      onChange={(e) => setNewSlot(e.target.value)}
                      className="bg-transparent border-none outline-none text-sm w-full px-2 py-1.5 font-semibold text-gray-700 placeholder:text-gray-300"
                    />
                    <button 
                      onClick={addSlot}
                      className="p-1.5 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <h4 className="text-lg font-bold text-gray-900">Salon is Closed</h4>
              <p className="text-gray-500 max-w-xs text-center mt-2">
                No slots are available for booking on this date. Toggle "Salon Open" to enable slots.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Configured Dates List */}
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Configured Dates</h3>
            <p className="text-sm text-gray-500">Dates with custom availability or closed status</p>
          </div>
          <div className="px-3 py-1 bg-pink-50 text-pink-600 rounded-full text-xs font-bold">
            {availability.length} Dates
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {availability.sort((a, b) => a.date.localeCompare(b.date)).map((item) => (
            <div 
              key={item.date}
              className={cn(
                "flex items-center justify-between p-4 rounded-2xl border transition-all group",
                selectedDate === item.date 
                  ? "bg-pink-50 border-pink-200" 
                  : "bg-gray-50 border-gray-100 hover:border-pink-100"
              )}
            >
              <button 
                onClick={() => setSelectedDate(item.date)}
                className="flex-1 text-left"
              >
                <p className="text-sm font-bold text-gray-900">
                  {format(parseISO(item.date), "MMM d, yyyy")}
                </p>
                <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">
                  {item.isClosed ? "Closed" : `${item.slots.length} Slots`}
                </p>
              </button>
              <button 
                onClick={() => setIsDeletingDate(item.date)}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {availability.length === 0 && (
            <div className="col-span-full py-8 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
              <p className="text-gray-400 text-sm font-medium">No custom dates configured yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Date Confirmation Modal */}
      <AnimatePresence>
        {isDeletingDate && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeletingDate(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Reset Date?</h3>
              <p className="text-gray-500 mb-8">
                Are you sure you want to delete the custom availability for <strong>{format(parseISO(isDeletingDate), "MMMM d, yyyy")}</strong>? It will revert to default settings.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeletingDate(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => deleteAvailabilityDate(isDeletingDate)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-red-200"
                >
                  Reset Date
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CURRENCIES = [
  { code: "PHP", symbol: "₱" },
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "JPY", symbol: "¥" },
];

const SERVICE_IMAGES: Record<string, string> = {
  "Gel Manicure": "https://images.unsplash.com/photo-1632345031435-8727f6897d53?auto=format&fit=crop&q=80&w=800",
  "Regular Polish": "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&q=80&w=800",
  "Acrylic Full Set": "https://images.unsplash.com/photo-1607779097040-26e80aa78e66?auto=format&fit=crop&q=80&w=800",
  "Acrylic Refill": "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&q=80&w=800",
  "Pedicure": "https://images.unsplash.com/photo-1519415510236-8559b1985602?auto=format&fit=crop&q=80&w=800",
  "Foot Spa": "https://images.unsplash.com/photo-1519415943484-9fa1873496d4?auto=format&fit=crop&q=80&w=800",
  "Nail Art": "https://images.unsplash.com/photo-1604902396830-aca29e19b067?auto=format&fit=crop&q=80&w=800",
  "Gel Removal": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800",
  "Paraffin Wax": "https://images.unsplash.com/photo-1516238840914-94dfc0c873ae?auto=format&fit=crop&q=80&w=800",
  "French Tip": "https://images.unsplash.com/photo-1600007183804-8991e8543b8a?auto=format&fit=crop&q=80&w=800",
  "Polygel Extension": "https://images.unsplash.com/photo-1634712282287-14ed57b9cc89?auto=format&fit=crop&q=80&w=800",
  "Dip Powder": "https://images.unsplash.com/photo-1629190882740-24436dad607f?auto=format&fit=crop&q=80&w=800",
};

const NAIL_SERVICES = Object.keys(SERVICE_IMAGES);

const ServicesPage = ({ services }: { services: Service[] }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [newService, setNewService] = useState({ 
    name: "", 
    price: 0, 
    currency: "PHP",
    duration: "", 
    description: "", 
    isActive: true 
  });

  const addService = async () => {
    if (!newService.name || !newService.price) return;
    try {
      const serviceWithImage = {
        ...newService,
        image: SERVICE_IMAGES[newService.name] || "https://images.unsplash.com/photo-1610992015732-2449b0c26670?auto=format&fit=crop&q=80&w=800"
      };
      await addDoc(collection(db, "services"), serviceWithImage);
      setNewService({ 
        name: "", 
        price: 0, 
        currency: "PHP",
        duration: "", 
        description: "", 
        isActive: true 
      });
      setIsAdding(false);
    } catch (err) {
      console.error("Error adding service:", err);
    }
  };

  const toggleServiceActive = async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "services", id), { isActive: !currentStatus });
    } catch (err) {
      console.error("Error toggling service status:", err);
    }
  };

  const deleteService = async (id: string) => {
    try {
      await deleteDoc(doc(db, "services", id));
      setIsDeleting(null);
    } catch (err) {
      console.error("Error deleting service:", err);
    }
  };

  const updateServicePrice = async () => {
    if (!editingService) return;
    try {
      await updateDoc(doc(db, "services", editingService.id), {
        price: Number(editingService.price),
        currency: editingService.currency
      });
      setEditingService(null);
    } catch (err) {
      console.error("Error updating service price:", err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Services Management</h1>
          <p className="text-gray-500">Manage the services offered at LuxeNails.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-pink-200"
        >
          <Plus className="w-5 h-5" />
          Add Service
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service) => (
          <div key={service.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden">
            <div className="h-40 w-full relative overflow-hidden">
              <img 
                src={service.image || "https://images.unsplash.com/photo-1610992015732-2449b0c26670?auto=format&fit=crop&q=80&w=800"} 
                alt={service.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                <h3 className="text-lg font-bold text-white">{service.name}</h3>
                {editingService?.id === service.id ? (
                  <div className="flex items-center gap-1 bg-white/90 backdrop-blur-sm p-1 rounded-lg shadow-lg">
                    <select
                      value={editingService.currency}
                      onChange={(e) => setEditingService({ ...editingService, currency: e.target.value })}
                      className="text-xs font-bold bg-transparent border-none outline-none text-gray-900"
                    >
                      {CURRENCIES.map(c => (
                        <option key={c.code} value={c.code}>{c.symbol}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={editingService.price}
                      onChange={(e) => setEditingService({ ...editingService, price: Number(e.target.value) })}
                      className="w-16 text-sm font-bold bg-transparent border-none outline-none text-gray-900"
                      autoFocus
                    />
                    <button 
                      onClick={updateServicePrice}
                      className="p-1 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => setEditingService(null)}
                      className="p-1 bg-gray-200 text-gray-600 rounded-md hover:bg-gray-300 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => setEditingService(service)}
                    className="flex items-center gap-1.5 text-white font-bold bg-pink-500/80 backdrop-blur-sm px-2 py-1 rounded-lg text-sm hover:bg-pink-600 transition-all group/price"
                  >
                    <span className="text-xs">{CURRENCIES.find(c => c.code === service.currency)?.symbol || "$"}</span>
                    <span>{service.price}</span>
                    <Settings className="w-3 h-3 opacity-0 group-hover/price:opacity-100 transition-opacity ml-1" />
                  </button>
                )}
              </div>
            </div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                  service.isActive ? "bg-pink-50 text-pink-500" : "bg-gray-100 text-gray-400"
                )}>
                  <Settings className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleServiceActive(service.id, service.isActive)}
                    className={cn(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                      service.isActive ? "bg-pink-500" : "bg-gray-200"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                        service.isActive ? "translate-x-6" : "translate-x-1"
                      )}
                    />
                  </button>
                  <button 
                    onClick={() => setIsDeleting(service.id)}
                    className="p-2 hover:bg-red-50 rounded-lg text-red-400 hover:text-red-600 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-gray-500 mb-4 line-clamp-2">{service.description}</p>
              <div className="flex items-center gap-1.5 text-gray-400 text-xs font-medium pt-4 border-t border-gray-50">
                <Clock className="w-3.5 h-3.5" />
                <span>{service.duration}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isDeleting && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleting(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Service?</h3>
              <p className="text-gray-500 mb-8">
                Are you sure you want to delete this service? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleting(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => deleteService(isDeleting)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-red-200"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-pink-50/30">
                <h3 className="text-xl font-bold text-gray-900">Add New Service</h3>
                <button 
                  onClick={() => setIsAdding(false)}
                  className="p-2 hover:bg-white rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-8 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Service Name</label>
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={newService.name}
                      onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                      placeholder="e.g. Gel Manicure"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {NAIL_SERVICES.map(name => (
                        <button
                          key={name}
                          onClick={() => setNewService({ ...newService, name })}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[10px] font-bold transition-all border",
                            newService.name === name 
                              ? "bg-pink-100 border-pink-200 text-pink-600" 
                              : "bg-white border-gray-100 text-gray-400 hover:border-pink-100 hover:text-pink-400"
                          )}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Price & Currency</label>
                    <div className="flex gap-2">
                      <select
                        value={newService.currency}
                        onChange={(e) => setNewService({ ...newService, currency: e.target.value })}
                        className="w-24 px-2 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all text-sm font-bold text-gray-700"
                      >
                        {CURRENCIES.map(c => (
                          <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                        ))}
                      </select>
                      <input 
                        type="number" 
                        value={newService.price}
                        onChange={(e) => setNewService({ ...newService, price: Number(e.target.value) })}
                        className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Duration</label>
                    <input 
                      type="text" 
                      value={newService.duration}
                      onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all"
                      placeholder="e.g. 45 mins"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Description</label>
                  <textarea 
                    value={newService.description}
                    onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none transition-all h-24 resize-none"
                    placeholder="Brief description of the service..."
                  />
                </div>
                <button 
                  onClick={addService}
                  className="w-full bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-pink-100 mt-4"
                >
                  Create Service
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Test connection
    const testConnection = async () => {
      try {
        const { getDocFromServer } = await import("firebase/firestore");
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error: any) {
        if (error.message?.includes('the client is offline')) {
          console.error("Firebase connection error: The client is offline. Check your configuration.");
        }
      }
    };
    testConnection();

    const qBookings = query(collection(db, "bookings"), orderBy("createdAt", "desc"));
    const unsubBookings = onSnapshot(qBookings, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "bookings");
      // Fallback: try without ordering if index is missing
      const unsubFallback = onSnapshot(collection(db, "bookings"), (snapshot) => {
        setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
      }, (err) => handleFirestoreError(err, OperationType.GET, "bookings (fallback)"));
      return unsubFallback;
    });

    const unsubAvailability = onSnapshot(collection(db, "availability"), (snapshot) => {
      setAvailability(snapshot.docs.map(doc => doc.data() as Availability));
    }, (error) => handleFirestoreError(error, OperationType.GET, "availability"));

    const unsubServices = onSnapshot(collection(db, "services"), (snapshot) => {
      setServices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));
    }, (error) => handleFirestoreError(error, OperationType.GET, "services"));

    return () => {
      unsubBookings();
      unsubAvailability();
      unsubServices();
    };
  }, [user]);

  const reserveSlot = async (date: string, time: string) => {
    try {
      const availabilityDoc = await getDoc(doc(db, "availability", date));
      if (availabilityDoc.exists()) {
        const data = availabilityDoc.data() as Availability;
        const updatedSlots = data.slots.map(s => {
          const slotTime = typeof s === 'string' ? s : s.time;
          if (slotTime === time) {
            const slotData = typeof s === 'object' ? s : { 
              time: s, 
              isAvailable: true, 
              isBooked: false, 
              capacity: 1, 
              currentBookings: 0 
            };
            const newCurrentBookings = slotData.currentBookings + 1;
            return { 
              ...slotData, 
              currentBookings: newCurrentBookings, 
              isBooked: true, 
              isAvailable: slotData.capacity > newCurrentBookings 
            };
          }
          return s;
        });
        await updateDoc(doc(db, "availability", date), { slots: updatedSlots });
      }
    } catch (err) {
      console.error("Error reserving slot:", err);
    }
  };

  const releaseSlot = async (date: string, time: string) => {
    try {
      const availabilityDoc = await getDoc(doc(db, "availability", date));
      if (availabilityDoc.exists()) {
        const data = availabilityDoc.data() as Availability;
        const updatedSlots = data.slots.map(s => {
          const slotTime = typeof s === 'string' ? s : s.time;
          if (slotTime === time) {
            const slotData = typeof s === 'object' ? s : { 
              time: s, 
              isAvailable: true, 
              isBooked: false, 
              capacity: 1, 
              currentBookings: 0 
            };
            const newCurrentBookings = Math.max(0, slotData.currentBookings - 1);
            return { 
              ...slotData, 
              currentBookings: newCurrentBookings, 
              isBooked: newCurrentBookings > 0, 
              isAvailable: slotData.capacity > newCurrentBookings 
            };
          }
          return s;
        });
        await updateDoc(doc(db, "availability", date), { slots: updatedSlots });
      }
    } catch (err) {
      console.error("Error releasing slot:", err);
    }
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 font-medium animate-pulse">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-10 rounded-[40px] shadow-2xl shadow-pink-100 border border-pink-50 w-full max-w-md text-center"
        >
          <div className="w-20 h-20 bg-pink-500 rounded-3xl flex items-center justify-center text-white font-bold text-4xl shadow-xl shadow-pink-200 mx-auto mb-8">
            N
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Portal</h1>
          <p className="text-gray-500 mb-10">Sign in to manage your salon bookings and availability.</p>
          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-100 hover:border-pink-200 hover:bg-pink-50 text-gray-700 font-bold py-4 rounded-2xl transition-all duration-300 group"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            Sign in with Google
          </button>
          <p className="mt-8 text-xs text-gray-400">
            Authorized personnel only. Access is monitored.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        
        <main className={cn(
          "flex-1 transition-all duration-300 min-w-0",
          sidebarOpen ? "lg:ml-[280px]" : "lg:ml-[80px]"
        )}>
          <Topbar user={user} toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
          
          <div className="p-6 md:p-10 max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard bookings={bookings} services={services} availability={availability} reserveSlot={reserveSlot} />} />
              <Route path="/bookings" element={<BookingsPage bookings={bookings} reserveSlot={reserveSlot} releaseSlot={releaseSlot} />} />
              <Route path="/availability" element={<AvailabilityPage availability={availability} />} />
              <Route path="/services" element={<ServicesPage services={services} />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}
