import { Link, useParams } from "wouter";
import { ChevronRight, Download, ExternalLink, Bookmark, BookmarkCheck, Tag, User, Calendar, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetResource,
  useListBookmarks,
  useAddBookmark,
  useRemoveBookmark,
  getGetResourceQueryKey,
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

export default function ResourcePage() {
  const { id } = useParams<{ id: string }>();
  const resourceId = Number(id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: resource, isLoading } = useGetResource(resourceId, {
    query: { enabled: !!resourceId, queryKey: getGetResourceQueryKey(resourceId) },
  });
  const { data: bookmarks } = useListBookmarks();
  const addBookmark = useAddBookmark();
  const removeBookmark = useRemoveBookmark();

  const isBookmarked = bookmarks?.some((b) => b.resourceId === resourceId) ?? false;

  const handleBookmark = () => {
    if (isBookmarked) {
      removeBookmark.mutate({ resourceId }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListBookmarksQueryKey() }); toast({ title: "Bookmark removed" }); },
      });
    } else {
      addBookmark.mutate({ resourceId }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListBookmarksQueryKey() }); toast({ title: "Bookmarked!" }); },
      });
    }
  };

  if (isLoading) return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
  if (!resource) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-muted-foreground">Resource not found.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6 flex-wrap">
        <Link href="/browse" className="hover:text-foreground">Browse</Link>
        {resource.semesterName && <><ChevronRight className="w-3.5 h-3.5" /><span>{resource.semesterName}</span></>}
        {resource.subjectName && <><ChevronRight className="w-3.5 h-3.5" /><span>{resource.subjectName}</span></>}
        {resource.topicName && resource.topicId && <><ChevronRight className="w-3.5 h-3.5" /><Link href={`/topic/${resource.topicId}`} className="hover:text-foreground">{resource.topicName}</Link></>}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium truncate max-w-[200px]">{resource.title}</span>
      </nav>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1 min-w-0">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[resource.type] ?? typeColors.pdf} mb-3 inline-block`}>{resource.type.toUpperCase()}</span>
            <h1 className="text-2xl font-bold leading-tight">{resource.title}</h1>
          </div>
          <Button
            variant={isBookmarked ? "default" : "outline"}
            size="sm"
            onClick={handleBookmark}
            className="shrink-0"
            data-testid="button-bookmark-resource"
          >
            {isBookmarked ? <BookmarkCheck className="w-4 h-4 mr-2" /> : <Bookmark className="w-4 h-4 mr-2" />}
            {isBookmarked ? "Saved" : "Save"}
          </Button>
        </div>

        {resource.description && (
          <p className="text-muted-foreground mb-4 leading-relaxed">{resource.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-4">
          {resource.uploaderName && (
            <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" />{resource.uploaderName}</span>
          )}
          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{new Date(resource.createdAt).toLocaleDateString()}</span>
          <span className="flex items-center gap-1"><Bookmark className="w-3.5 h-3.5" />{resource.bookmarkCount} saves</span>
        </div>

        {resource.tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap mb-4">
            <Tag className="w-3.5 h-3.5 text-muted-foreground" />
            {resource.tags.map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
          </div>
        )}

        {resource.fileUrl && (
          <div className="pt-4 border-t border-border">
            <Button asChild size="lg" className="w-full" data-testid="button-download-resource">
              <a href={resource.fileUrl} target="_blank" rel="noreferrer">
                {resource.type === "link" ? <ExternalLink className="w-4 h-4 mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                {resource.type === "link" ? "Open Link" : `View / Download ${resource.type.toUpperCase()}`}
              </a>
            </Button>
          </div>
        )}
        {!resource.fileUrl && (
          <div className="pt-4 border-t border-border text-center text-muted-foreground text-sm">
            No download link available for this resource.
          </div>
        )}
      </div>

      {resource.topicId && (
        <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-xl p-4">
          <div>
            <p className="font-medium text-sm">Practice Questions</p>
            <p className="text-xs text-muted-foreground">Test your knowledge on {resource.topicName}</p>
          </div>
          <Button asChild size="sm" variant="outline" data-testid="button-practice-from-resource">
            <Link href={`/practice/${resource.topicId}`}><Brain className="w-4 h-4 mr-2" />Practice</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
