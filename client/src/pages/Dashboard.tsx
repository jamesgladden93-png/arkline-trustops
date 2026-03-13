import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Plus, FileText, Clock, CheckCircle, AlertCircle } from "lucide-react";

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "processing":
        return <Clock className="w-5 h-5 text-blue-500 animate-spin" />;
      case "failed":
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <FileText className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      draft: "bg-slate-700 text-slate-200",
      uploaded: "bg-slate-600 text-slate-100",
      processing: "bg-blue-700 text-blue-100",
      completed: "bg-green-700 text-green-100",
      failed: "bg-red-700 text-red-100",
    };
    return badges[status] || badges.draft;
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Navigation */}
      <nav className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/53974602-75B7-4045-B66A-0FBD4703743E_08e5a5be.png"
              alt="Arkline Logo"
              className="h-8 w-auto"
            />
            <h1 className="text-xl font-bold text-white">TrustOps Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-300">{user?.email}</span>
            <Button
              onClick={() => {
                navigate("/");
              }}
              variant="outline"
              size="sm"
            >
              Logout
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">My Questionnaires</h2>
            <p className="text-slate-400">Manage your security questionnaires and compliance documents</p>
          </div>
          <Button
            onClick={handleCreateQuestionnaire}
            className="bg-cyan-500 hover:bg-cyan-600 text-white"
            disabled={createMutation.isPending}
          >
            <Plus className="w-5 h-5 mr-2" />
            {createMutation.isPending ? "Creating..." : "New Questionnaire"}
          </Button>
        </div>

        {/* Questionnaires Grid */}
        {listQuery.isLoading ? (
          <div className="text-center py-12">
            <p className="text-slate-400">Loading questionnaires...</p>
          </div>
        ) : questionnaires.length === 0 ? (
          <Card className="bg-slate-800 border-slate-700 p-12 text-center">
            <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No questionnaires yet</h3>
            <p className="text-slate-400 mb-6">Create your first questionnaire to get started</p>
            <Button
              onClick={handleCreateQuestionnaire}
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
            >
              Create Questionnaire
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {questionnaires.map((q) => (
              <Card
                key={q.id}
                className="bg-slate-800 border-slate-700 hover:border-cyan-500 transition-colors cursor-pointer"
                onClick={() => navigate(`/questionnaire/${q.id}`)}
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-1">{q.title}</h3>
                      <p className="text-sm text-slate-400">ID: {q.id}</p>
                    </div>
                    {getStatusIcon(q.status)}
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-400">Progress</span>
                      <span className="text-xs font-semibold text-white">{q.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full transition-all"
                        style={{ width: `${q.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold px-2 py-1 rounded ${getStatusBadge(q.status)}`}>
                      {q.status.charAt(0).toUpperCase() + q.status.slice(1)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(q.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
