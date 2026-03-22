import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import {
  Plus,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  LayoutDashboard,
  ShieldCheck,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [questionnaires, setQuestionnaires] = useState<any[]>([]);

  const listQuery = trpc.questionnaires.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const createMutation = trpc.questionnaires.create.useMutation();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (listQuery.data) {
      setQuestionnaires(listQuery.data);
    }
  }, [listQuery.data]);

  const handleCreateQuestionnaire = async () => {
    try {
      const title = prompt("Enter questionnaire title:");
      if (!title) return;

      const newQuestionnaire = await createMutation.mutateAsync({
        title,
        description: "",
      });

      setQuestionnaires([...questionnaires, newQuestionnaire]);
      toast.success("Questionnaire created successfully!");
      navigate(`/questionnaire/${newQuestionnaire.id}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to create questionnaire");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case "processing":
        return <Clock className="w-4 h-4 text-cyan-400 animate-spin" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <FileText className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      draft: "bg-slate-700/60 text-slate-300 border border-slate-600",
      uploaded: "bg-slate-600/60 text-slate-200 border border-slate-500",
      processing: "bg-cyan-900/60 text-cyan-300 border border-cyan-700",
      completed: "bg-emerald-900/60 text-emerald-300 border border-emerald-700",
      failed: "bg-red-900/60 text-red-300 border border-red-700",
    };
    return badges[status] || badges.draft;
  };

  if (!isAuthenticated) {
    return null;
  }

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0].toUpperCase() ?? "?";

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col bg-slate-900 border-r border-slate-800 shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/53974602-75B7-4045-B66A-0FBD4703743E_08e5a5be.png"
            alt="Arkline"
            className="h-7 w-auto"
          />
          <span className="text-white font-semibold text-base tracking-tight">TrustOps</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-800 text-white text-sm font-medium">
            <LayoutDashboard className="w-4 h-4 text-cyan-400" />
            Dashboard
          </button>
          <button
            onClick={() => navigate("/compliance-docs")}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm font-medium transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Compliance Docs
          </button>
          <button
            onClick={() => navigate("/settings")}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm font-medium transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </nav>

        {/* User footer */}
        <div className="px-3 py-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name || "User"}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-500 hover:text-slate-300 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-8 py-4 bg-slate-950 border-b border-slate-800 shrink-0">
          <div>
            <h1 className="text-xl font-semibold text-white">Questionnaires</h1>
            <p className="text-sm text-slate-400">
              {questionnaires.length} total
            </p>
          </div>
          <Button
            onClick={handleCreateQuestionnaire}
            className="bg-cyan-500 hover:bg-cyan-400 text-white font-medium"
            disabled={createMutation.isPending}
          >
            <Plus className="w-4 h-4 mr-2" />
            {createMutation.isPending ? "Creating..." : "New Questionnaire"}
          </Button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {listQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-44 rounded-xl bg-slate-800/50 animate-pulse" />
              ))}
            </div>
          ) : questionnaires.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-24 text-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center mb-4">
                <FileText className="w-7 h-7 text-slate-500" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">No questionnaires yet</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-xs">
                Upload a security questionnaire and your compliance docs to get started.
              </p>
              <Button
                onClick={handleCreateQuestionnaire}
                className="bg-cyan-500 hover:bg-cyan-400 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Questionnaire
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {questionnaires.map((q) => (
                <Card
                  key={q.id}
                  className="bg-slate-900 border-slate-800 hover:border-slate-600 transition-all cursor-pointer group"
                  onClick={() => navigate(`/questionnaire/${q.id}`)}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0 mr-3">
                        <h3 className="font-semibold text-white truncate group-hover:text-cyan-400 transition-colors">
                          {q.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(q.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      {getStatusIcon(q.status)}
                    </div>

                    {q.status === "processing" && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-slate-400">Processing</span>
                          <span className="text-xs font-medium text-white">{q.progress}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-1.5">
                          <div
                            className="bg-cyan-500 h-1.5 rounded-full transition-all"
                            style={{ width: `${q.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getStatusBadge(q.status)}`}>
                        {q.status.charAt(0).toUpperCase() + q.status.slice(1)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
