import { Link, useParams } from "wouter";
import { ChevronRight, FileText, Brain, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetSubject, useListTopics, getGetSubjectQueryKey, getListTopicsQueryKey } from "@workspace/api-client-react";

export default function SubjectPage() {
  const { id } = useParams<{ id: string }>();
  const subjectId = Number(id);

  const { data: subject, isLoading: subjectLoading } = useGetSubject(subjectId, {
    query: { enabled: !!subjectId, queryKey: getGetSubjectQueryKey(subjectId) },
  });
  const { data: topics, isLoading: topicsLoading } = useListTopics(
    { subjectId },
    { query: { enabled: !!subjectId, queryKey: getListTopicsQueryKey({ subjectId }) } }
  );

  if (subjectLoading) return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
      <Skeleton className="h-8 w-1/2" /><Skeleton className="h-20 rounded-xl" />
    </div>
  );
  if (!subject) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-muted-foreground">Subject not found.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-4 flex-wrap">
        <Link href="/browse" className="hover:text-foreground">Browse</Link>
        {subject.semesterName && <><ChevronRight className="w-3.5 h-3.5" /><span>{subject.semesterName}</span></>}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{subject.name}</span>
      </nav>

      <div className="mb-6">
        <div className="flex items-start justify-between mb-2">
          <div>
            <Badge variant="outline" className="font-mono text-xs mb-2">{subject.code}</Badge>
            <h1 className="text-3xl font-bold">{subject.name}</h1>
          </div>
        </div>
        {subject.description && <p className="text-muted-foreground mt-2">{subject.description}</p>}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-3">
          <span className="flex items-center gap-1"><Layers className="w-4 h-4" />{subject.topicCount} topics</span>
          <span className="flex items-center gap-1"><FileText className="w-4 h-4" />{subject.resourceCount} resources</span>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-4">Topics</h2>
      {topicsLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {topics?.map((topic, idx) => (
            <Link key={topic.id} href={`/topic/${topic.id}`}>
              <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-all cursor-pointer group flex items-center gap-4" data-testid={`card-topic-${topic.id}`}>
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-sm font-bold font-mono shrink-0">{idx + 1}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium group-hover:text-primary transition-colors">{topic.name}</h3>
                  {topic.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{topic.description}</p>}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                  <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{topic.resourceCount}</span>
                  <span className="flex items-center gap-1"><Brain className="w-3.5 h-3.5" />{topic.questionCount}</span>
                  <ChevronRight className="w-4 h-4 text-primary" />
                </div>
              </div>
            </Link>
          ))}
          {topics?.length === 0 && <p className="text-muted-foreground py-8 text-center">No topics yet.</p>}
        </div>
      )}
    </div>
  );
}
