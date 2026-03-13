import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { ArrowLeft, Upload, Download, CheckCircle, AlertCircle, Clock, Loader } from "lucide-react";

export default function QuestionnaireDetail() {
  const [, navigate] = useLocation();
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const questionnaireId = parseInt(id || "0");

  const [questionnaire, setQuestionnaire] = useState<any>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [uploadingQuestionnaire, setUploadingQuestionnaire] = useState(false);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  const getQuery = trpc.questionnaires.getById.useQuery(
    { id: questionnaireId },
    { enabled: isAuthenticated && questionnaireId > 0 }
  );

  const getStatusQuery = trpc.questionnaires.getStatus.useQuery(
    { questionnaireId },
    { enabled: isAuthenticated && questionnaireId > 0, refetchInterval: 5000 }
  );

  const uploadQuestionnaireMutation = trpc.questionnaires.uploadQuestionnaire.useMutation();
  const uploadDocsMutation = trpc.questionnaires.uploadComplianceDocs.useMutation();
  const submitMutation = trpc.questionnaires.submit.useMutation();
  const downloadQuery = trpc.questionnaires.download.useQuery(
    { questionnaireId },
    { enabled: false }
  );

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (getQuery.data) {
      setQuestionnaire(getQuery.data);
    }
  }, [getQuery.data]);

  useEffect(() => {
    if (getStatusQuery.data) {
      setQuestionnaire(getStatusQuery.data.questionnaire);
    }
  }, [getStatusQuery.data]);

  const handleUploadQuestionnaire = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingQuestionnaire(true);
    try {
      const buffer = await file.arrayBuffer();
      await uploadQuestionnaireMutation.mutateAsync({
        questionnaireId,
        fileName: file.name,
        fileData: Buffer.from(buffer),
        mimeType: file.type,
      });
      toast.success("Questionnaire uploaded successfully!");
      getQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to upload questionnaire");
    } finally {
      setUploadingQuestionnaire(false);
      e.target.value = "";
    }
  };

  const handleUploadDocs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploadingDocs(true);
    try {
      const files = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const buffer = await file.arrayBuffer();
        files.push({
          fileName: file.name,
          fileData: Buffer.from(buffer),
          mimeType: file.type,
        });
      }

      await uploadDocsMutation.mutateAsync({
        questionnaireId,
        files,
      });
      toast.success(`${files.length} document(s) uploaded successfully!`);
      getQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to upload documents");
    } finally {
      setUploadingDocs(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async () => {
    try {
      await submitMutation.mutateAsync({ questionnaireId });
      toast.success("Questionnaire submitted for processing!");
      getStatusQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit questionnaire");
    }
  };

  const handleDownload = async () => {
    try {
      const result = await downloadQuery.refetch();
      if (result.data) {
        window.open(result.data.url, "_blank");
        toast.success("Download started!");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to download questionnaire");
    }
  };

  if (!questionnaire) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 text-cyan-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading questionnaire...</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-400";
      case "processing":
        return "text-blue-400";
      case "failed":
        return "text-red-400";
      default:
        return "text-slate-400";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Navigation */}
      <nav className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Button
            onClick={() => navigate("/dashboard")}
            variant="ghost"
            size="sm"
            className="text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-bold text-white flex-1">{questionnaire.title}</h1>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Card */}
        <Card className="bg-slate-800 border-slate-700 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Status</h2>
            <span className={`text-lg font-bold ${getStatusColor(questionnaire.status)}`}>
              {questionnaire.status.charAt(0).toUpperCase() + questionnaire.status.slice(1)}
            </span>
          </div>

          {questionnaire.status === "processing" && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-400">Processing Progress</span>
                <span className="text-sm font-semibold text-white">{questionnaire.progress}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3">
                <div
                  className="bg-blue-500 h-3 rounded-full transition-all"
                  style={{ width: `${questionnaire.progress}%` }}
                />
              </div>
            </div>
          )}

          {questionnaire.errorMessage && (
            <div className="bg-red-900/30 border border-red-700 rounded p-3 text-red-200 text-sm">
              <AlertCircle className="w-4 h-4 inline mr-2" />
              {questionnaire.errorMessage}
            </div>
          )}
        </Card>

        {/* Upload Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Upload Questionnaire */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Questionnaire
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              Upload the security questionnaire (Excel file) from your customer
            </p>
            <label className="block">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleUploadQuestionnaire}
                disabled={uploadingQuestionnaire || questionnaire.status === "processing"}
                className="hidden"
                id="questionnaire-upload"
              />
              <Button
                onClick={() => document.getElementById("questionnaire-upload")?.click()}
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-white"
                disabled={uploadingQuestionnaire || questionnaire.status === "processing"}
              >
                {uploadingQuestionnaire ? "Uploading..." : "Choose File"}
              </Button>
            </label>
          </Card>

          {/* Upload Compliance Docs */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Compliance Docs
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              Upload SOC 2, ISO, policies, and other compliance documents
            </p>
            <label className="block">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleUploadDocs}
                disabled={uploadingDocs || questionnaire.status === "processing"}
                className="hidden"
                id="docs-upload"
              />
              <Button
                onClick={() => document.getElementById("docs-upload")?.click()}
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-white"
                disabled={uploadingDocs || questionnaire.status === "processing"}
              >
                {uploadingDocs ? "Uploading..." : "Choose Files"}
              </Button>
            </label>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-8">
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            disabled={questionnaire.status === "processing" || questionnaire.status === "completed" || submitMutation.isPending}
          >
            {submitMutation.isPending ? "Submitting..." : "Submit for Processing"}
          </Button>

          {questionnaire.status === "completed" && (
            <Button
              onClick={handleDownload}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              disabled={downloadQuery.isFetching}
            >
              <Download className="w-5 h-5 mr-2" />
              {downloadQuery.isFetching ? "Downloading..." : "Download Result"}
            </Button>
          )}
        </div>

        {/* Info */}
        <Card className="bg-slate-800 border-slate-700 p-6">
          <h3 className="text-lg font-semibold text-white mb-4">How it works</h3>
          <ol className="space-y-3 text-slate-400 text-sm">
            <li className="flex gap-3">
              <span className="text-cyan-400 font-bold">1.</span>
              <span>Upload the security questionnaire (Excel file)</span>
            </li>
            <li className="flex gap-3">
              <span className="text-cyan-400 font-bold">2.</span>
              <span>Upload your compliance documents (SOC 2, ISO, policies, etc.)</span>
            </li>
            <li className="flex gap-3">
              <span className="text-cyan-400 font-bold">3.</span>
              <span>Click "Submit for Processing" to start AI-assisted response drafting</span>
            </li>
            <li className="flex gap-3">
              <span className="text-cyan-400 font-bold">4.</span>
              <span>We'll process your questionnaire and prepare responses</span>
            </li>
            <li className="flex gap-3">
              <span className="text-cyan-400 font-bold">5.</span>
              <span>Download the completed questionnaire when ready</span>
            </li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
