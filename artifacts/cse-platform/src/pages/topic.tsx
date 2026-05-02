import { Link, useParams } from "wouter";
import { ChevronRight, FileText, Brain, Tag, Download, ExternalLink, Bookmark, BookmarkCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useGetTopic,
  useListResources,
  useListQuestions,
  useAddBookmark,
  useRemoveBookmark,
  useListBookmarks,
  getGetTopicQueryKey,
  getListResourcesQueryKey,
  getListQuestionsQueryKey,
  getListBookmarksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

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

export default function TopicPage() {
  const { id } = useParams<{ id: string }>();
  const topicId = Number(id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: topic, isLoading: topicLoading } = useGetTopic(topicId, {
    query: { enabled: !!topicId, queryKey: getGetTopicQueryKey(topicId) },
  });
  const { data: resources, isLoading: resourcesLoading } = useListResources(
    { topicId, status: "approved" },
    { query: { enabled: !!topicId, queryKey: getListResourcesQueryKey({ topicId, status: "approved" }) } }
  );
  const { data: questions, isLoading: questionsLoading } = useListQuestions(
    { topicId, status: "approved" },
    { query: { enabled: !!topicId, queryKey: getListQuestionsQueryKey({ topicId, status: "approved" }) } }
  );
  const { data: bookmarks } = useListBookmarks();
  const addBookmark = useAddBookmark();
  const removeBookmark = useRemoveBookmark();

  const bookmarkedIds = new Set(bookmarks?.map((b) => b.resourceId) ?? []);

  const handleBookmark = (resourceId: number) => {
    if (bookmarkedIds.has(resourceId)) {
      removeBookmark.mutate({ resourceId }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListBookmarksQueryKey() }); toast({ title: "Bookmark removed" }); },
      });
    } else {
      addBookmark.mutate({ resourceId }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListBookmarksQueryKey() }); toast({ title: "Bookmarked!" }); },
      });
    }
  };

  if (topicLoading) return <div className="max-w-4xl mx-auto px-4 py-8 space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-6 w-1/2" /></div>;
  if (!topic) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-muted-foreground">Topic not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-4 flex-wrap">
        <Link href="/browse" className="hover:text-foreground">Browse</Link>
        {topic.subjectName && <><ChevronRight className="w-3.5 h-3.5" /><span>{topic.subjectName}</span></>}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{topic.name}</span>
      </nav>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{topic.name}</h1>
        {topic.description && <p className="text-muted-foreground mb-3">{topic.description}</p>}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><FileText className="w-4 h-4" />{topic.resourceCount} resources</span>
          <span className="flex items-center gap-1"><Brain className="w-4 h-4" />{topic.questionCount} questions</span>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <Button asChild size="sm" data-testid="button-practice-topic">
          <Link href={`/practice/${topicId}`}>Practice Questions</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/contribute">Contribute</Link>
        </Button>
      </div>

      <Tabs defaultValue="resources">
        <TabsList className="mb-4">
          <TabsTrigger value="resources" data-testid="tab-resources">Resources ({topic.resourceCount})</TabsTrigger>
          <TabsTrigger value="questions" data-testid="tab-questions">Questions ({topic.questionCount})</TabsTrigger>
        </TabsList>

        <TabsContent value="resources" className="space-y-3">
          {resourcesLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : resources?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No resources yet. <Link href="/contribute" className="text-primary hover:underline">Add one!</Link></p>
            </div>
          ) : resources?.map((r) => (
            <div key={r.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4 hover:border-primary/30 transition-all" data-testid={`card-resource-${r.id}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 flex-wrap">
                  <Link href={`/resource/${r.id}`}>
                    <h3 className="font-medium hover:text-primary transition-colors cursor-pointer">{r.title}</h3>
                  </Link>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${typeColors[r.type] ?? typeColors.pdf}`}>{r.type}</span>
                </div>
                {r.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{r.description}</p>}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {r.tags.slice(0, 3).map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs"><Tag className="w-2.5 h-2.5 mr-1" />{t}</Badge>
                  ))}
                  {r.uploaderName && <span className="text-xs text-muted-foreground ml-auto">by {r.uploaderName}</span>}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <Button
                  variant="ghost" size="icon"
                  className="h-8 w-8"
                  onClick={() => handleBookmark(r.id)}
                  data-testid={`button-bookmark-${r.id}`}
                >
                  {bookmarkedIds.has(r.id) ? <BookmarkCheck className="w-4 h-4 text-primary" /> : <Bookmark className="w-4 h-4" />}
                </Button>
                {r.fileUrl && (
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <a href={r.fileUrl} target="_blank" rel="noreferrer" data-testid={`link-resource-${r.id}`}>
                      {r.type === "link" ? <ExternalLink className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="questions" className="space-y-3">
          {questionsLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
          ) : questions?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Brain className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No questions yet. <Link href="/contribute" className="text-primary hover:underline">Add one!</Link></p>
            </div>
          ) : (
            <>
              <div className="flex justify-end mb-2">
                <Button asChild size="sm" data-testid="button-start-practice">
                  <Link href={`/practice/${topicId}`}>Start Practice Mode</Link>
                </Button>
              </div>
              {questions?.map((q) => (
                <div key={q.id} className="bg-card border border-border rounded-xl p-4" data-testid={`card-question-${q.id}`}>
                  <div className="flex items-start gap-2 mb-2">
                    <p className="flex-1 font-medium text-sm">{q.questionText}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${difficultyColors[q.difficulty] ?? difficultyColors.medium}`}>{q.difficulty}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs">{q.questionType}</Badge>
                    {q.options.length > 0 && <span>{q.options.length} options</span>}
                  </div>
                </div>
              ))}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
