import { CheckCircle, XCircle, Shield, FileText, Brain, BarChart2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useListPendingResources,
  useListPendingQuestions,
  useApproveResource,
  useRejectResource,
  useApproveQuestion,
  useRejectQuestion,
  useGetStatsOverview,
  useGetSubjectBreakdown,
  getListPendingResourcesQueryKey,
  getListPendingQuestionsQueryKey,
  getGetStatsOverviewQueryKey,
  getListResourcesQueryKey,
  getListQuestionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const typeColors: Record<string, string> = {
  pdf: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  note: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  image: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  link: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};
const diffColors: Record<string, string> = {
  easy: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  hard: "bg-red-100 text-red-800",
};

export default function AdminPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: pendingResources, isLoading: prLoading } = useListPendingResources();
  const { data: pendingQuestions, isLoading: pqLoading } = useListPendingQuestions();
  const { data: stats, isLoading: statsLoading } = useGetStatsOverview();
  const { data: breakdown, isLoading: breakdownLoading } = useGetSubjectBreakdown();

  const approveResource = useApproveResource();
  const rejectResource = useRejectResource();
  const approveQuestion = useApproveQuestion();
  const rejectQuestion = useRejectQuestion();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: getListPendingResourcesQueryKey() });
    qc.invalidateQueries({ queryKey: getListPendingQuestionsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetStatsOverviewQueryKey() });
    qc.invalidateQueries({ queryKey: getListResourcesQueryKey() });
    qc.invalidateQueries({ queryKey: getListQuestionsQueryKey() });
  };

  const handleApproveResource = (id: number) => {
    approveResource.mutate({ id }, { onSuccess: () => { invalidateAll(); toast({ title: "Resource approved" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) });
  };
  const handleRejectResource = (id: number) => {
    rejectResource.mutate({ id }, { onSuccess: () => { invalidateAll(); toast({ title: "Resource rejected" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) });
  };
  const handleApproveQuestion = (id: number) => {
    approveQuestion.mutate({ id }, { onSuccess: () => { invalidateAll(); toast({ title: "Question approved" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) });
  };
  const handleRejectQuestion = (id: number) => {
    rejectQuestion.mutate({ id }, { onSuccess: () => { invalidateAll(); toast({ title: "Question rejected" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <Badge variant="secondary" className="ml-auto">
          {(pendingResources?.length ?? 0) + (pendingQuestions?.length ?? 0)} pending
        </Badge>
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-xl p-4 text-center" data-testid="stat-total-resources">
            <p className="text-3xl font-bold font-mono text-primary">{stats.totalResources}</p>
            <p className="text-xs text-muted-foreground mt-1">Approved Resources</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 text-center" data-testid="stat-total-questions">
            <p className="text-3xl font-bold font-mono text-primary">{stats.totalQuestions}</p>
            <p className="text-xs text-muted-foreground mt-1">Approved Questions</p>
          </div>
          <div className="bg-card border border-red-200 dark:border-red-800 rounded-xl p-4 text-center" data-testid="stat-pending-review">
            <p className="text-3xl font-bold font-mono text-red-600 dark:text-red-400">{stats.pendingReview}</p>
            <p className="text-xs text-muted-foreground mt-1">Pending Review</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 text-center" data-testid="stat-total-bookmarks">
            <p className="text-3xl font-bold font-mono text-primary">{stats.totalBookmarks}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Bookmarks</p>
          </div>
        </div>
      )}

      <Tabs defaultValue="resources">
        <TabsList className="mb-4">
          <TabsTrigger value="resources" data-testid="tab-admin-resources">
            Pending Resources
            {(pendingResources?.length ?? 0) > 0 && <Badge className="ml-2 h-5 min-w-5 text-xs">{pendingResources?.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="questions" data-testid="tab-admin-questions">
            Pending Questions
            {(pendingQuestions?.length ?? 0) > 0 && <Badge className="ml-2 h-5 min-w-5 text-xs">{pendingQuestions?.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="breakdown">Subject Breakdown</TabsTrigger>
        </TabsList>

        <TabsContent value="resources" className="space-y-3">
          {prLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          ) : pendingResources?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-500 opacity-60" />
              <p className="font-medium">All clear! No pending resources.</p>
            </div>
          ) : pendingResources?.map((r) => (
            <div key={r.id} className="bg-card border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-4" data-testid={`card-pending-resource-${r.id}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 mb-1">
                  <h3 className="font-medium text-sm">{r.title}</h3>
                  <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[r.type] ?? typeColors.pdf}`}>{r.type}</span>
                </div>
                {r.description && <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{r.description}</p>}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {r.subjectName && <span>{r.subjectName}</span>}
                  {r.topicName && <><span>•</span><span>{r.topicName}</span></>}
                  {r.uploaderName && <span>by {r.uploaderName}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm" variant="outline"
                  className="border-green-500 text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                  onClick={() => handleApproveResource(r.id)}
                  disabled={approveResource.isPending}
                  data-testid={`button-approve-resource-${r.id}`}
                >
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />Approve
                </Button>
                <Button
                  size="sm" variant="outline"
                  className="border-red-500 text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                  onClick={() => handleRejectResource(r.id)}
                  disabled={rejectResource.isPending}
                  data-testid={`button-reject-resource-${r.id}`}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" />Reject
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="questions" className="space-y-3">
          {pqLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : pendingQuestions?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-500 opacity-60" />
              <p className="font-medium">All clear! No pending questions.</p>
            </div>
          ) : pendingQuestions?.map((q) => (
            <div key={q.id} className="bg-card border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-4" data-testid={`card-pending-question-${q.id}`}>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm mb-1">{q.questionText}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {q.subjectName && <span>{q.subjectName}</span>}
                  {q.topicName && <><span>•</span><span>{q.topicName}</span></>}
                  <span className={`px-2 py-0.5 rounded-full font-medium ${diffColors[q.difficulty] ?? diffColors.medium}`}>{q.difficulty}</span>
                  <Badge variant="outline" className="text-xs">{q.questionType}</Badge>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm" variant="outline"
                  className="border-green-500 text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                  onClick={() => handleApproveQuestion(q.id)}
                  disabled={approveQuestion.isPending}
                  data-testid={`button-approve-question-${q.id}`}
                >
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />Approve
                </Button>
                <Button
                  size="sm" variant="outline"
                  className="border-red-500 text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                  onClick={() => handleRejectQuestion(q.id)}
                  disabled={rejectQuestion.isPending}
                  data-testid={`button-reject-question-${q.id}`}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" />Reject
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="breakdown">
          {breakdownLoading ? (
            <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
          ) : (
            <div className="space-y-2">
              {breakdown?.sort((a, b) => b.resourceCount - a.resourceCount).map((s) => (
                <div key={s.subjectId} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4" data-testid={`row-subject-${s.subjectId}`}>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{s.subjectName}</p>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{s.resourceCount} resources</span>
                    <span className="flex items-center gap-1"><Brain className="w-3.5 h-3.5" />{s.questionCount} questions</span>
                  </div>
                </div>
              ))}
              {breakdown?.length === 0 && <p className="text-center py-8 text-muted-foreground">No data available.</p>}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
