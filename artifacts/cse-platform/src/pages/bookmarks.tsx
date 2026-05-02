import { Link } from "wouter";
import { Bookmark, BookmarkX, FileText, Tag, ExternalLink, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListBookmarks,
  useRemoveBookmark,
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

export default function BookmarksPage() {
  const { data: bookmarks, isLoading } = useListBookmarks();
  const removeBookmark = useRemoveBookmark();
  const qc = useQueryClient();
  const { toast } = useToast();

  const handleRemove = (resourceId: number) => {
    removeBookmark.mutate({ resourceId }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListBookmarksQueryKey() }); toast({ title: "Bookmark removed" }); },
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Bookmark className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">My Bookmarks</h1>
        {!isLoading && bookmarks && <Badge variant="secondary" className="ml-auto">{bookmarks.length} saved</Badge>}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : bookmarks?.length === 0 ? (
        <div className="text-center py-16">
          <Bookmark className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-30" />
          <h2 className="text-xl font-bold mb-2">No bookmarks yet</h2>
          <p className="text-muted-foreground mb-6">Save resources while browsing to find them here later.</p>
          <Button asChild>
            <Link href="/browse">Browse Resources</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks?.map((bm) => {
            const r = bm.resource;
            return (
              <div key={bm.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4 hover:border-primary/30 transition-all" data-testid={`card-bookmark-${bm.id}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap mb-1">
                    <Link href={`/resource/${r.id}`}>
                      <h3 className="font-medium hover:text-primary transition-colors cursor-pointer">{r.title}</h3>
                    </Link>
                    <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[r.type] ?? typeColors.pdf}`}>{r.type}</span>
                  </div>
                  {r.description && <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{r.description}</p>}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    {r.subjectName && <span>{r.subjectName}</span>}
                    {r.topicName && <><span>•</span><span>{r.topicName}</span></>}
                    {r.tags.slice(0, 2).map((t) => <Badge key={t} variant="secondary" className="text-xs"><Tag className="w-2.5 h-2.5 mr-1" />{t}</Badge>)}
                    <span className="ml-auto text-xs opacity-60">Saved {new Date(bm.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  {r.fileUrl && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                      <a href={r.fileUrl} target="_blank" rel="noreferrer" data-testid={`link-resource-${r.id}`}>
                        {r.type === "link" ? <ExternalLink className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                      </a>
                    </Button>
                  )}
                  <Button
                    variant="ghost" size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemove(r.id)}
                    data-testid={`button-remove-bookmark-${bm.id}`}
                  >
                    <BookmarkX className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
