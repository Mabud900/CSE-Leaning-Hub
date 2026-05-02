import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Search, FileText, Brain, Filter, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useSearch,
  useListSemesters,
  useListSubjects,
  getSearchQueryKey,
  getListSubjectsQueryKey,
} from "@workspace/api-client-react";

const typeColors: Record<string, string> = {
  pdf: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  note: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  image: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  link: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

const difficultyColors: Record<string, string> = {
  easy: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  hard: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const { data: semesters } = useListSemesters();
  const { data: subjects } = useListSubjects(
    selectedSemesterId ? { semesterId: selectedSemesterId } : undefined,
    { query: { enabled: !!selectedSemesterId, queryKey: getListSubjectsQueryKey({ semesterId: selectedSemesterId ?? undefined }) } }
  );

  const params = {
    q: debouncedQuery || " ",
    ...(selectedSemesterId ? { semesterId: selectedSemesterId } : {}),
    ...(selectedSubjectId ? { subjectId: selectedSubjectId } : {}),
    ...(selectedType ? { type: selectedType } : {}),
  };

  const { data: results, isLoading } = useSearch(params, {
    query: { enabled: debouncedQuery.length > 0 || true, queryKey: getSearchQueryKey(params) },
  });

  const clearFilters = () => {
    setSelectedSemesterId(null);
    setSelectedSubjectId(null);
    setSelectedType(null);
  };

  const hasFilters = selectedSemesterId || selectedSubjectId || selectedType;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Search Resources</h1>

      <div className="bg-card border border-border rounded-xl p-4 mb-6 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, PDFs, questions..."
            className="pl-9"
            data-testid="input-search"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
          <Select value={selectedSemesterId?.toString() ?? ""} onValueChange={(v) => { setSelectedSemesterId(v ? Number(v) : null); setSelectedSubjectId(null); }}>
            <SelectTrigger className="w-36 h-8 text-xs" data-testid="select-semester">
              <SelectValue placeholder="Semester" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Semesters</SelectItem>
              {semesters?.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>

          {selectedSemesterId && (
            <Select value={selectedSubjectId?.toString() ?? ""} onValueChange={(v) => setSelectedSubjectId(v ? Number(v) : null)}>
              <SelectTrigger className="w-40 h-8 text-xs" data-testid="select-subject">
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Subjects</SelectItem>
                {subjects?.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}

          <Select value={selectedType ?? ""} onValueChange={(v) => setSelectedType(v || null)}>
            <SelectTrigger className="w-32 h-8 text-xs" data-testid="select-type">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Types</SelectItem>
              <SelectItem value="pdf">PDF</SelectItem>
              <SelectItem value="note">Note</SelectItem>
              <SelectItem value="image">Image</SelectItem>
              <SelectItem value="link">Link</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs gap-1">
              <X className="w-3 h-3" />Clear filters
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : debouncedQuery ? (
        <Tabs defaultValue="resources">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="resources">Resources ({results?.resources.length ?? 0})</TabsTrigger>
              <TabsTrigger value="questions">Questions ({results?.questions.length ?? 0})</TabsTrigger>
            </TabsList>
            {results && <p className="text-sm text-muted-foreground">{results.total} total results</p>}
          </div>

          <TabsContent value="resources" className="space-y-3">
            {results?.resources.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground"><FileText className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No resources found</p></div>
            ) : results?.resources.map((r) => (
              <Link key={r.id} href={`/resource/${r.id}`}>
                <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-all cursor-pointer" data-testid={`card-resource-${r.id}`}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-medium hover:text-primary transition-colors">{r.title}</h3>
                    <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[r.type] ?? typeColors.pdf}`}>{r.type}</span>
                  </div>
                  {r.description && <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{r.description}</p>}
                  <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                    {r.subjectName && <span>{r.subjectName}</span>}
                    {r.topicName && <><span>•</span><span>{r.topicName}</span></>}
                    <span className="ml-auto">{r.bookmarkCount} saves</span>
                  </div>
                  {r.tags.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {r.tags.slice(0, 3).map((t) => <Badge key={t} variant="secondary" className="text-xs"><Tag className="w-2.5 h-2.5 mr-1" />{t}</Badge>)}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </TabsContent>

          <TabsContent value="questions" className="space-y-3">
            {results?.questions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground"><Brain className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No questions found</p></div>
            ) : results?.questions.map((q) => (
              <div key={q.id} className="bg-card border border-border rounded-xl p-4" data-testid={`card-question-${q.id}`}>
                <div className="flex items-start gap-2 mb-2">
                  <p className="flex-1 font-medium text-sm">{q.questionText}</p>
                  <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColors[q.difficulty] ?? difficultyColors.medium}`}>{q.difficulty}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {q.subjectName && <span>{q.subjectName}</span>}
                  {q.topicName && <><span>•</span><span>{q.topicName}</span></>}
                  <Badge variant="outline" className="text-xs ml-auto">{q.questionType}</Badge>
                  {q.topicId && (
                    <Button asChild variant="ghost" size="sm" className="h-6 text-xs">
                      <Link href={`/practice/${q.topicId}`}>Practice</Link>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          <Search className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">Search for anything</p>
          <p className="text-sm">Notes, PDFs, practice questions across all subjects</p>
        </div>
      )}
    </div>
  );
}
