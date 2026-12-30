import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from "react";
import { io } from "socket.io-client";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import LandingPage from "./components/LandingPage";
import Auth from "./components/Auth";
import ErrorBoundary from "./components/ErrorBoundary";
import PoweredByNext from "./components/PoweredByNext";
import { NavigationItem, User } from "./types";
import toast, { Toaster } from "react-hot-toast";
import { useTheme } from "./contexts/ThemeContext";

// Lazy-loaded feature chunks for fast initial mobile/school loads
const Assignments = lazy(() => import("./components/Assignments"));
const Analytics = lazy(() => import("./components/Analytics"));
const SubjectsPage = lazy(() => import("./components/SubjectsPage"));
const Focus = lazy(() => import("./components/Focus"));
const Settings = lazy(() => import("./components/Settings"));
const AdminUsers = lazy(() => import("./components/AdminUsers"));
const CodingEngine = lazy(() => import("./components/CodingEngine"));
const FullStackSandbox = lazy(() => import("./components/FullStackSandbox"));
const EngineBlocks = lazy(() => import("./components/EngineBlocks"));
const ML4Kids = lazy(() => import("./components/ML4Kids"));
const NextTeach = lazy(() => import("./components/NextTeach"));
const Projects = lazy(() => import("./components/Projects"));
const Utilities = lazy(() => import("./components/Utilities"));
const JuniorCode = lazy(() => import("./components/JuniorCode"));
const CodeBattle = lazy(() => import("./components/CodeBattle"));
const SuperTestStudentWrapper = lazy(() => import("./components/SuperTestStudentWrapper"));
const AdminSuperTestDashboard = lazy(() => import("./components/AdminSuperTestDashboard"));
const BlogList = lazy(() => import("./components/Blog/BlogList"));
const BlogPost = lazy(() => import("./components/Blog/BlogPost"));
const BlogDashboard = lazy(() => import("./components/Blog/BlogDashboard"));
const LearningPath = lazy(() => import("./components/LearningPath"));
const TermPlan = lazy(() => import("./components/TermPlan"));
const InstructorReportForm = lazy(() => import("./components/InstructorReportForm"));
const AdminReportDashboard = lazy(() => import("./components/AdminReportDashboard"));
const TeacherClassroomHub = lazy(() => import("./components/Classroom/TeacherClassroomHub"));
const GameCenter = lazy(() => import("./components/Game/GameCenter"));
const PaymentPlan = lazy(() => import("./components/PaymentPlan"));
const AllTrainers = lazy(() => import("./components/AllTrainers"));

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://futurelab-server.onrender.com"
)
  .trim()
  .replace(/^VITE_API_BASE_URL=/i, "")
  .replace(/\/+$/, "");

// Bidirectional slug mapping so browser Back/Forward and deep links work cleanly
const TAB_TO_HASH: Record<NavigationItem, string> = {
  Hub: "hub",
  Courses: "courses",
  Assignments: "assignments",
  Focus: "focus",
  "AI Study Coach": "ai-coach",
  "Learning Path": "learning-path",
  "Junior Code": "junior-code",
  "Code Battle": "code-battle",
  "Super Test": "super-test",
  Games: "fun-activities",
  "Coding Engine": "coding-engine",
  "DB Sandbox": "advance-coding",
  Analytics: "analytics",
  "Engine Blocks": "engine-blocks",
  ML4Kids: "ml4kids",
  "NEXT Teach": "next-teach",
  Projects: "projects",
  Blog: "blog",
  Trainers: "trainers",
  Settings: "settings",
  Utilities: "utilities",
  "Admin Users": "admin-users",
  "Write Blog": "write-blog",
  Classroom: "classroom",
  Reports: "reports",
  "School Registry": "school-registry",
  "Term Plan": "term-plan",
};

const HASH_TO_TAB: Record<string, NavigationItem> = Object.entries(TAB_TO_HASH).reduce(
  (acc, [tab, slug]) => {
    acc[slug] = tab as NavigationItem;
    return acc;
  },
  {} as Record<string, NavigationItem>
);

function getInitialTabFromHash(): NavigationItem {
  try {
    const raw = window.location.hash.replace(/^#\/?/, "").toLowerCase();
    if (raw && HASH_TO_TAB[raw]) return HASH_TO_TAB[raw];
  } catch {
    // ignore
  }
  return "Hub";
}

function clearPrivateDeviceStorage() {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("userData");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("petx_period_data");
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("fl_private_") || k === "selectedInstructor")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem("pendingSignupUserData");
  } catch {
    // ignore storage errors
  }
}

const PageLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-32 gap-4">
    <div className="w-10 h-10 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
    <p className="text-slate-400 text-xs font-black uppercase tracking-widest animate-pulse">
      Loading module...
    </p>
  </div>
);

const App: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [isAuthenticated, setIsAuthenticated] = useState(
    !!localStorage.getItem("token"),
  );
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [activeTab, setActiveTabState] = useState<NavigationItem>(getInitialTabFromHash);
  const [tabResetKey, setTabResetKey] = useState(0);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [selectedBlogPostSlug, setSelectedBlogPostSlug] = useState<string | null>(null);
  const [showAllTrainers, setShowAllTrainers] = useState(false);
  const [userData, setUserData] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem("userData");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isForcingLogoutRef = useRef(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentContext, setPaymentContext] = useState<"signup" | "trainer">("signup");
  const [pendingUserData, setPendingUserData] = useState<any>(null);

  // Sync activeTab changes with URL hash so browser Back/Forward works cleanly
  const setActiveTab = useCallback((tab: NavigationItem) => {
    setActiveTabState(tab);
    try {
      const slug = TAB_TO_HASH[tab] || "hub";
      const targetHash = `#${slug}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, "", targetHash);
      }
    } catch {
      // ignore history errors
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialTabFromHash();
      setActiveTabState(next);
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
    };
  }, []);

  // Immediately clear session + private device data and refresh to logged-out state when account is deleted/revoked
  const forceLogoutAndRefresh = useCallback((reason?: string) => {
    if (isForcingLogoutRef.current) return;
    isForcingLogoutRef.current = true;
    clearPrivateDeviceStorage();
    try {
      sessionStorage.setItem(
        "fl_logout_notice",
        reason || "Your account is no longer active. You have been logged out."
      );
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    setUserData(null);
    setShowPayment(false);
    setAuthMode(null);
    window.location.replace("/");
  }, []);

  // Focus Timer Global State
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [focusMode, setFocusMode] = useState<"Work" | "Break">("Work");

  const fetchUserData = async (token?: string) => {
    const authToken = token || localStorage.getItem("token");
    if (!authToken) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/user/me`, {
        headers: { "x-auth-token": authToken },
      });
      if (response.ok) {
        const data = await response.json();
        setUserData(data);
        localStorage.setItem("userData", JSON.stringify(data));
        if (data?.needsProfileSetup) {
          setActiveTab("Settings");
        }
      } else if (response.status === 401 || response.status === 403 || response.status === 404) {
        forceLogoutAndRefresh("Your account is no longer active. You have been logged out.");
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  };

  useEffect(() => {
    // Show one-time notice if redirected after automatic forced logout
    try {
      const notice = sessionStorage.getItem("fl_logout_notice");
      if (notice) {
        sessionStorage.removeItem("fl_logout_notice");
        toast.error(notice, { duration: 5000 });
      }
    } catch {
      // ignore
    }

    const checkAuth = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const response = await fetch(`${API_BASE_URL}/api/user/me`, {
            headers: { "x-auth-token": token },
          });
          if (response.ok) {
            const data = await response.json();
            setUserData(data);
            localStorage.setItem("userData", JSON.stringify(data));
            setIsAuthenticated(true);
            if (data?.needsProfileSetup) {
              setActiveTab("Settings");
            }
          } else if (response.status === 401 || response.status === 403 || response.status === 404) {
            forceLogoutAndRefresh("Your account has been removed or deactivated.");
          }
        } catch (error) {
          console.error("Auth check failed (network/server error)", error);
        }
      }
      setIsLoadingAuth(false);
    };

    // Re-hydrate pending signup data if user refreshed
    const savedPending = sessionStorage.getItem("pendingSignupUserData");
    if (savedPending && !isAuthenticated && !showPayment) {
      try {
        const parsed = JSON.parse(savedPending);
        setPendingUserData(parsed);
        setShowPayment(true);
        setAuthMode(null);
      } catch {
        // ignore
      }
    }

    checkAuth();
  }, [forceLogoutAndRefresh]);

  // Real-time Socket.IO listener for instant force-logout when an admin deletes this account
  useEffect(() => {
    if (!isAuthenticated) return;
    const uid = userData?._id || (userData as any)?.id;
    if (!uid) return;

    const socket = io(API_BASE_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    const registerUserRoom = () => {
      socket.emit("user:register", { userId: String(uid) });
    };

    socket.on("connect", registerUserRoom);
    socket.on("user:force_logout", (payload?: { reason?: string }) => {
      forceLogoutAndRefresh(
        payload?.reason || "Your account has been removed by an administrator."
      );
    });

    return () => {
      socket.off("connect", registerUserRoom);
      socket.off("user:force_logout");
      socket.disconnect();
    };
  }, [isAuthenticated, userData?._id, forceLogoutAndRefresh]);

  // Scale-friendly Heartbeat (60s) + Active Study Time tracking + Focus/Visibility check + Cross-Tab logout sync
  // Socket.IO handles instant admin deletions; 60s heartbeat catches direct DB deletions & logs active lab minutes
  useEffect(() => {
    if (!isAuthenticated) return;

    let lastInteractionAt = Date.now();
    const markInteraction = () => {
      lastInteractionAt = Date.now();
    };

    const verifySession = async (isPeriodicTick = false) => {
      const token = localStorage.getItem("token");
      if (!token) {
        forceLogoutAndRefresh("Your session has ended.");
        return;
      }
      // Count active study minute only on periodic 60s ticks while tab is visible and user interacted in last 3 mins
      const isActivelyStudying =
        isPeriodicTick &&
        document.visibilityState === "visible" &&
        Date.now() - lastInteractionAt <= 3 * 60 * 1000;

      try {
        const res = await fetch(`${API_BASE_URL}/api/user/heartbeat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token,
          },
          body: JSON.stringify({
            active: isActivelyStudying,
            activeMinutes: isActivelyStudying ? 1 : 0,
          }),
        });
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          forceLogoutAndRefresh("Your account has been deleted or deactivated.");
        }
      } catch {
        // Ignore transient offline/network errors so offline students aren't kicked out
      }
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        markInteraction();
        verifySession(false);
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === "token" && !e.newValue) {
        forceLogoutAndRefresh("You have been logged out.");
      }
    };

    verifySession(false);
    const interval = setInterval(() => verifySession(true), 60000);
    window.addEventListener("pointerdown", markInteraction, { passive: true });
    window.addEventListener("keydown", markInteraction, { passive: true });
    window.addEventListener("scroll", markInteraction, { passive: true });
    window.addEventListener("touchstart", markInteraction, { passive: true });
    window.addEventListener("mousemove", markInteraction, { passive: true });
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("storage", onStorage);

    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerdown", markInteraction);
      window.removeEventListener("keydown", markInteraction);
      window.removeEventListener("scroll", markInteraction);
      window.removeEventListener("touchstart", markInteraction);
      window.removeEventListener("mousemove", markInteraction);
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("storage", onStorage);
    };
  }, [isAuthenticated, forceLogoutAndRefresh]);

  // Global fetch interceptor: verifies session on 401 before forcing logout so transient sub-endpoint errors never wipe unsaved student work
  useEffect(() => {
    if (!isAuthenticated) return;
    const originalFetch = window.fetch.bind(window);
    let verifying401 = false;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await originalFetch(input, init);
      try {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
        const isApiCall = url.startsWith(API_BASE_URL);
        const isAuthEndpoint = url.includes("/api/auth/") || url.includes("/api/user/me");
        const token = localStorage.getItem("token");
        if (isApiCall && !isAuthEndpoint && token && response.status === 401 && !verifying401) {
          verifying401 = true;
          originalFetch(`${API_BASE_URL}/api/user/me`, {
            headers: { "x-auth-token": token },
          })
            .then((meRes) => {
              if (meRes.status === 401 || meRes.status === 403 || meRes.status === 404) {
                forceLogoutAndRefresh("Your account is no longer active. You have been logged out.");
              }
            })
            .catch(() => { })
            .finally(() => {
              verifying401 = false;
            });
        }
      } catch {
        // never interfere with normal fetch resolution
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [isAuthenticated, forceLogoutAndRefresh]);

  // Handle Paystack redirect back after payment
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference");
    const paymentType = params.get("payment_type");

    if (reference) {
      if (paymentType === "signup") {
        const storedPendingUser = sessionStorage.getItem("pendingSignupUserData");
        if (storedPendingUser) {
          const parsedPending = JSON.parse(storedPendingUser);
          fetch(`${API_BASE_URL}/api/auth/register-with-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...parsedPending, reference }),
          })
            .then((r) => r.json())
            .then((data) => {
              if (data.token) {
                sessionStorage.removeItem("pendingSignupUserData");
                window.history.replaceState({}, "", "/");
                setShowPayment(false);
                setAuthMode("login");
                toast.success(
                  "Account created successfully! Please log in to continue.",
                );
              } else {
                toast.error(
                  data.message || "Registration failed after payment",
                );
              }
            })
            .catch(console.error);
        }
      } else if (localStorage.getItem("token")) {
        fetch(`${API_BASE_URL}/api/payment/verify/${reference}`, {
          headers: { "x-auth-token": localStorage.getItem("token") || "" },
        })
          .then((r) => r.json())
          .then((data) => {
            if (data.subscription?.status === "active") {
              window.history.replaceState({}, "", "/");
              fetchUserData();
              setIsAuthenticated(true);
              setShowPayment(false);
            }
          })
          .catch(console.error);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      if (focusMode === "Work") {
        const logFocus = async () => {
          try {
            await fetch(`${API_BASE_URL}/api/analytics/focus`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-auth-token": localStorage.getItem("token") || "",
              },
              body: JSON.stringify({ duration: 25 }),
            });
            toast.success("Focus session complete! Bonus XP logged.");
            fetchUserData();
          } catch (err) {
            console.error("Error logging focus session:", err);
          }
        };
        logFocus();
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, focusMode]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(focusMode === "Work" ? 25 * 60 : 5 * 60);
  };
  const changeMode = (mode: "Work" | "Break") => {
    setFocusMode(mode);
    setIsActive(false);
    setTimeLeft(mode === "Work" ? 25 * 60 : 5 * 60);
  };
  const adjustTimer = (seconds: number) => {
    setTimeLeft((prev) => Math.max(60, prev + seconds));
  };
  const startPowerHour = () => {
    setFocusMode("Work");
    setTimeLeft(60 * 60);
    setIsActive(true);
    setActiveTab("Focus");
    toast.success("Power Hour started! 60 minutes of deep coding focus.");
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    setAuthMode(null);
    fetchUserData();
  };

  const handlePaymentNeeded = (user: any) => {
    sessionStorage.setItem("pendingSignupUserData", JSON.stringify(user));
    setPendingUserData(user);
    setAuthMode(null);
    setPaymentContext("signup");
    setShowPayment(true);
  };

  const handlePaymentSuccess = () => {
    setShowPayment(false);
    setIsAuthenticated(true);
    fetchUserData();
  };

  const handlePaymentSkip = () => {
    sessionStorage.removeItem("pendingSignupUserData");
    setPendingUserData(null);
    setShowPayment(false);
    setAuthMode(null);
  };

  const handleLogout = () => {
    clearPrivateDeviceStorage();
    setIsAuthenticated(false);
    setUserData(null);
    setActiveTab("Hub");
    window.history.replaceState(null, "", "/");
  };

  const handleAssignTrainer = async (trainerId: string, trainer: any) => {
    localStorage.setItem(
      "selectedInstructor",
      JSON.stringify({
        id: trainerId,
        fullName: trainer.fullName,
        rate: trainer.instructorProfile?.monthlyRate || 20000,
      }),
    );
    setPaymentContext("trainer");
    setShowPayment(true);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const handleScroll = () => {
      if (scrollContainerRef.current) {
        setShowScrollTop(scrollContainerRef.current.scrollTop > 200);
      }
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll);
      container.scrollTo(0, 0);
      handleScroll();
    }
    return () => container?.removeEventListener("scroll", handleScroll);
  }, [activeTab]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center font-inter">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-slate-400 font-medium animate-pulse">
            Initializing FutureLab...
          </p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case "Hub":
        return (
          <Dashboard
            userData={userData}
            onNavigate={(tab) => setActiveTab(tab)}
            onBlogClick={(slug) => {
              setActiveTab("Blog");
              setSelectedBlogPostSlug(slug);
            }}
          />
        );
      case "Assignments":
        return (
          <Assignments
            userData={userData}
            onUpdate={fetchUserData}
            onStartPowerHour={startPowerHour}
          />
        );
      case "Analytics":
        return <Analytics />;
      case "Courses":
        return <SubjectsPage userData={userData} onUpdate={fetchUserData} />;
      case "Focus":
        return (
          <Focus
            timeLeft={timeLeft}
            isActive={isActive}
            mode={focusMode}
            onToggle={toggleTimer}
            onReset={resetTimer}
            onChangeMode={changeMode}
            onAdjust={adjustTimer}
          />
        );
      case "Settings":
        return <Settings userData={userData} onUpdate={fetchUserData} />;
      case "Admin Users":
        return <AdminUsers userData={userData} isSchoolContext={false} />;
      case "School Registry":
        return <AdminUsers userData={userData} isSchoolContext={true} />;
      case "Games":
        return <GameCenter />;
      case "Junior Code":
        return <JuniorCode userData={userData} />;
      case "Code Battle":
        return <CodeBattle />;
      case "Super Test":
        if (userData?.isAdmin || userData?.isSchoolAdmin) {
          return (
            <AdminSuperTestDashboard
              schoolId={userData.school || "000000000000000000000000"}
            />
          );
        }
        return (
          <SuperTestStudentWrapper
            userData={userData}
            onBack={() => setActiveTab("Hub")}
          />
        );
      case "Coding Engine":
        return <CodingEngine />;
      case "DB Sandbox":
        return <FullStackSandbox onBack={() => setActiveTab("Hub")} />;
      case "Engine Blocks":
        return <EngineBlocks />;
      case "ML4Kids":
        return <ML4Kids onNavigate={(tab) => setActiveTab(tab)} />;
      case "NEXT Teach":
        return <NextTeach userData={userData} />;
      case "Projects":
        return <Projects userData={userData} />;
      case "Utilities":
        return <Utilities />;
      case "Blog":
        if (selectedBlogPostSlug) {
          return (
            <BlogPost
              slug={selectedBlogPostSlug}
              userData={userData}
              onBack={() => setSelectedBlogPostSlug(null)}
            />
          );
        }
        return (
          <BlogList onNavigate={(slug) => setSelectedBlogPostSlug(slug)} />
        );
      case "Write Blog":
        return <BlogDashboard userData={userData} />;
      case "Learning Path":
        return <LearningPath user={userData} />;
      case "Term Plan":
        return (
          <TermPlan
            user={userData}
            onOpenDBSandbox={() => setActiveTab("DB Sandbox")}
          />
        );
      case "Trainers":
        return (
          <AllTrainers
            userData={userData}
            onAssign={() => { }}
            onEngage={(trainer) => {
              handleAssignTrainer(trainer.id, trainer);
            }}
          />
        );
      case "Classroom":
        if (userData?.isAdmin || userData?.isSchoolAdmin || userData?.isInstructor) {
          return <TeacherClassroomHub userData={userData} />;
        }
        return (
          <div className="flex flex-col items-center justify-center h-full py-40 gap-4">
            <span className="text-5xl">🔒</span>
            <h2 className="text-2xl font-black text-white">Access Restricted</h2>
            <p className="text-slate-400 text-sm">
              Only teachers, school admins, and platform admins can access the Classroom Gradebook.
            </p>
          </div>
        );
      case "Reports":
        if (userData?.isAdmin || userData?.isSchoolAdmin)
          return <AdminReportDashboard />;
        if (userData?.isInstructor) return <InstructorReportForm />;
        return (
          <div className="flex flex-col items-center justify-center h-full py-40 gap-4">
            <span className="text-5xl">🔒</span>
            <h2 className="text-2xl font-black text-white">
              Access Restricted
            </h2>
            <p className="text-slate-400 text-sm">
              Only instructors and school admins can view reports.
            </p>
          </div>
        );
      default:
        return (
          <Dashboard
            userData={userData}
            onNavigate={(tab) => setActiveTab(tab)}
            onBlogClick={(slug) => {
              setActiveTab("Blog");
              setSelectedBlogPostSlug(slug);
            }}
          />
        );
    }
  };

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style:
            resolvedTheme === "light"
              ? {
                background: "#ffffff",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "1rem",
                fontWeight: "bold",
                boxShadow: "0 10px 25px rgba(15, 23, 42, 0.12)",
              }
              : {
                background: "#1e293b",
                color: "#fff",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "1rem",
                fontWeight: "bold",
              },
          success: {
            iconTheme: {
              primary: "#6366f1",
              secondary: "#fff",
            },
          },
        }}
      />

      {!isAuthenticated && !authMode && !showPayment && !showAllTrainers && (
        <LandingPage
          onStart={() => setAuthMode("signup")}
          onLogin={() => setAuthMode("login")}
          onViewAllTrainers={() => setShowAllTrainers(true)}
        />
      )}

      {showAllTrainers && !isAuthenticated && (
        <Suspense fallback={<PageLoader />}>
          <AllTrainers
            onBack={() => setShowAllTrainers(false)}
            onEngage={(trainer) => {
              localStorage.setItem("selectedInstructor", JSON.stringify(trainer));
              setShowAllTrainers(false);
              setAuthMode("signup");
            }}
          />
        </Suspense>
      )}

      {authMode && (
        <Auth
          mode={authMode}
          onBack={() => setAuthMode(null)}
          onSwitchMode={(mode) => setAuthMode(mode)}
          onSuccess={handleLogin}
          onPayment={handlePaymentNeeded}
        />
      )}

      {showPayment && !isAuthenticated && (
        <ErrorBoundary
          fallback={
            <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white font-black text-xl">
              Payment System Interrupted. Please refresh.
            </div>
          }
        >
          <Suspense fallback={<PageLoader />}>
            <PaymentPlan
              userData={pendingUserData}
              paymentContext={paymentContext}
              onSuccess={handlePaymentSuccess}
              onSkip={handlePaymentSkip}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isAuthenticated && showPayment && (
        <div className="fixed inset-0 z-[100] bg-slate-900">
          <Suspense fallback={<PageLoader />}>
            <PaymentPlan
              userData={userData}
              paymentContext={paymentContext}
              onSuccess={() => {
                setShowPayment(false);
                fetchUserData();
              }}
              onSkip={() => setShowPayment(false)}
            />
          </Suspense>
        </div>
      )}

      {isAuthenticated && !showPayment && (
        <div className="flex h-screen bg-slate-900 overflow-hidden font-inter text-slate-100 selection:bg-indigo-500/30">
          {isSidebarOpen && (
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          <Sidebar
            activeTab={activeTab}
            setActiveTab={(tab) => {
              if (tab === activeTab) {
                setTabResetKey((prev) => prev + 1);
              } else {
                setActiveTab(tab);
                setTabResetKey(0);
              }
              setSidebarOpen(false);
            }}
            isOpen={isSidebarOpen}
            onToggle={() => setSidebarOpen(!isSidebarOpen)}
            timerState={{ timeLeft, isActive, mode: focusMode }}
            onLogout={handleLogout}
            userData={userData}
          />

          <main
            ref={scrollContainerRef}
            className={`flex-1 ${activeTab === "Engine Blocks" || activeTab === "Coding Engine" || activeTab === "Junior Code" ? "overflow-hidden" : "overflow-y-auto"} h-full relative pt-16 md:pt-0`}
          >
            <header className="fixed top-0 left-0 right-0 h-16 bg-slate-900/80 backdrop-blur-xl flex items-center justify-between px-6 z-30 border-b border-slate-800 md:hidden">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open navigation menu"
                  className="p-2 text-slate-300 hover:bg-slate-800 rounded-xl border border-slate-800 transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16m-7 6h7"
                    />
                  </svg>
                </button>
                <div className="flex flex-col items-start group">
                  <span className="font-black text-xl tracking-tight text-white flex items-center">
                    <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center mr-2 shadow-lg shadow-indigo-600/30">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 text-white fill-current"
                      >
                        <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" />
                      </svg>
                    </div>
                    FutureLab
                  </span>
                  <PoweredByNext className="-mt-1 ml-1 opacity-60 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                title={resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition"
              >
                <span>{resolvedTheme === "dark" ? "☀️" : "🌙"}</span>
                <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
              </button>
            </header>

            <div
              className={`${activeTab === "Engine Blocks" || activeTab === "Coding Engine" || activeTab === "Junior Code" ? "h-full w-full" : "max-w-7xl mx-auto p-6 md:p-12"}`}
            >
              <ErrorBoundary key={`${activeTab}-${tabResetKey}`}>
                <Suspense fallback={<PageLoader />}>
                  {renderContent()}
                </Suspense>
              </ErrorBoundary>
            </div>

            {/* Scroll to Top Button */}
            <button
              onClick={scrollToTop}
              className={`fixed bottom-8 right-8 p-4 bg-indigo-600 text-white rounded-2xl shadow-2xl shadow-indigo-600/40 border border-indigo-500 transition-all duration-500 z-50 hover:scale-110 active:scale-95 group ${showScrollTop
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-12 pointer-events-none"
                }`}
              aria-label="Scroll to top"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 group-hover:-translate-y-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 10l7-7m0 0l7 7m-7-7v18"
                />
              </svg>
            </button>
          </main>
        </div>
      )}
    </>
  );
};

export default App;
