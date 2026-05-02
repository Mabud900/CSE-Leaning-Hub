import { useState, useEffect } from "react";
import { Link, useSearch } from "wouter";
import { ChevronRight, BookOpen, FileText, Brain, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useListSemesters,
  useListSubjects,
  useListTopics,
  getListSubjectsQueryKey,
  getListTopicsQueryKey,
} from "@workspace/api-client-react";

export default function BrowsePage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initialSemesterId = params.get("semester") ? Number(params.get("semester")) : null;

  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(initialSemesterId);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  useEffect(() => {
    if (initialSemesterId) setSelectedSemesterId(initialSemesterId);
  }, [initialSemesterId]);

  const { data: semesters, isLoading: semestersLoading } = useListSemesters();
  const { data: subjects, isLoading: subjectsLoading } = useListSubjects(
    selectedSemesterId ? { semesterId: selectedSemesterId } : undefined,
    { query: { enabled: !!selectedSemesterId, queryKey: getListSubjectsQueryKey({ semesterId: selectedSemesterId ?? undefined }) } }
  );
  const { data: topics, isLoading: topicsLoading } = useListTopics(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined,
    { query: { enabled: !!selectedSubjectId, queryKey: getListTopicsQueryKey({ subjectId: selectedSubjectId ?? undefined }) } }
  );

  const selectedSemester = semesters?.find((s) => s.id === selectedSemesterId);
  const selectedSubject = subjects?.find((s) => s.id === selectedSubjectId);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6 flex-wrap">
        <button onClick={() => { setSelectedSemesterId(null); setSelectedSubjectId(null); }} className="hover:text-foreground transition-colors">Browse</button>
        {selectedSemester && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <button onClick={() => setSelectedSubjectId(null)} className="hover:text-foreground transition-colors">{selectedSemester.name}</button>
          </>
        )}
        {selectedSubject && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium">{selectedSubject.name}</span>
          </>
        )}
      </nav>

      {/* Semesters */}
      {!selectedSemesterId && (
        <section>
          <h1 className="text-2xl font-bold mb-6">Choose a Semester</h1>
          {semestersLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {semesters?.map((sem) => (
                <button
                  key={sem.id}
                  onClick={() => setSelectedSemesterId(sem.id)}
                  className="bg-card border border-border rounded-xl p-6 text-left hover:border-primary/60 hover:shadow-md transition-all group"
                  data-testid={`button-semester-${sem.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-3xl font-bold font-mono text-primary">{sem.orderIndex}</p>
                      <p className="font-semibold mt-1">{sem.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">{sem.branch}</p>
                    </div>
                    <Badge variant="secondary">{sem.subjectCount} subjects</Badge>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-primary mt-3 group-hover:gap-2 transition-all">
                    <span>Explore</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Subjects */}
      {selectedSemesterId && !selectedSubjectId && (
        <section>
          <h1 className="text-2xl font-bold mb-2">{selectedSemester?.name}</h1>
          <p className="text-muted-foreground mb-6">Select a subject to explore topics and resources</p>
          {subjectsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjects?.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className="bg-card border border-border rounded-xl p-5 text-left hover:border-primary/60 hover:shadow-md transition-all group"
                  data-testid={`button-subject-${sub.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <Badge variant="outline" className="font-mono text-xs mb-2">{sub.code}</Badge>
                      <h3 className="font-semibold group-hover:text-primary transition-colors">{sub.name}</h3>
                      {sub.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{sub.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3">
                    <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" />{sub.topicCount} topics</span>
                    <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{sub.resourceCount} resources</span>
                    <span className="flex items-center gap-1 text-primary ml-auto group-hover:gap-2 transition-all">Explore <ChevronRight className="w-3.5 h-3.5" /></span>
                  </div>
                </button>
              ))}
              {subjects?.length === 0 && <p className="text-muted-foreground col-span-2 py-8 text-center">No subjects found for this semester yet.</p>}
            </div>
          )}
        </section>
      )}

      {/* Topics */}
      {selectedSubjectId && (
        <section>
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold">{selectedSubject?.name}</h1>
            <Button asChild variant="outline" size="sm">
              <Link href={`/subject/${selectedSubjectId}`}>Full subject page</Link>
            </Button>
          </div>
          <p className="text-muted-foreground mb-6">Topics in this subject</p>
          {topicsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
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
              {topics?.length === 0 && <p className="text-muted-foreground py-8 text-center">No topics found for this subject yet.</p>}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
