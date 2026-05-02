import { Link } from "wouter";
import { BookOpen, FileText, Brain, Users, ArrowRight, TrendingUp, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetStatsOverview,
  useGetPopularResources,
  useGetRecentResources,
  useListSemesters,
} from "@workspace/api-client-react";

function StatCard({ label, value, icon: Icon }: { label: string; value: number | string; icon: React.ElementType }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4" data-testid={`stat-card-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="text-2xl font-bold font-mono">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function ResourceCard({ resource }: { resource: { id: number; title: string; type: string; subjectName?: string | null; semesterName?: string | null; tags?: string[]; bookmarkCount: number } }) {
  const typeColors: Record<string, string> = {
    pdf: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    note: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
    image: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    link: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  };
  return (
    <Link href={`/resource/${resource.id}`}>
      <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer group" data-testid={`card-resource-${resource.id}`}>
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-medium text-sm leading-tight group-hover:text-primary transition-colors line-clamp-2">{resource.title}</h3>
          <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[resource.type] ?? typeColors.pdf}`}>{resource.type}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {resource.subjectName && <span>{resource.subjectName}</span>}
          {resource.semesterName && <><span>•</span><span>{resource.semesterName}</span></>}
        </div>
        <div className="flex items-center gap-1 mt-2">
          {resource.tags?.slice(0, 2).map((t) => (
            <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">{resource.bookmarkCount} saves</span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { data: stats, isLoading: statsLoading } = useGetStatsOverview();
  const { data: popular, isLoading: popularLoading } = useGetPopularResources({ limit: 6 });
  const { data: recent, isLoading: recentLoading } = useGetRecentResources({ limit: 6 });
  const { data: semesters, isLoading: semestersLoading } = useListSemesters();

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-12">
      {/* Hero */}
      <section className="text-center space-y-4 py-8">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-2">
          <Brain className="w-4 h-4" />
          Structured CSE Learning
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight">
          Study smarter with<br />
          <span className="text-primary font-mono">CSE Hub</span>
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto text-lg">
          Semester-wise notes, PDFs, and practice questions — all in one place, contributed and curated by the community.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Button asChild size="lg" data-testid="button-start-browsing">
            <Link href="/browse">Browse Subjects <ArrowRight className="w-4 h-4 ml-1" /></Link>
          </Button>
          <Button asChild variant="outline" size="lg" data-testid="button-practice">
            <Link href="/search">Search Resources</Link>
          </Button>
        </div>
      </section>

      {/* Stats */}
      <section>
        {statsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : stats ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Resources" value={stats.totalResources} icon={FileText} />
            <StatCard label="Practice Questions" value={stats.totalQuestions} icon={Brain} />
            <StatCard label="Subjects" value={stats.totalSubjects} icon={BookOpen} />
            <StatCard label="Topics" value={stats.totalTopics} icon={Users} />
          </div>
        ) : null}
      </section>

      {/* Semesters */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Browse by Semester</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/browse">View all <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
          </Button>
        </div>
        {semestersLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {semesters?.map((sem) => (
              <Link key={sem.id} href={`/browse?semester=${sem.id}`}>
                <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group" data-testid={`card-semester-${sem.id}`}>
                  <p className="text-2xl font-bold font-mono text-primary group-hover:scale-110 transition-transform inline-block">
                    {sem.orderIndex}
                  </p>
                  <p className="text-xs font-medium mt-1 text-foreground">Semester</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sem.subjectCount} subjects</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Resources */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Popular Resources</h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/search">See all <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
          </Button>
        </div>
        {popularLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {popular?.map((r) => <ResourceCard key={r.id} resource={r} />)}
            {(!popular || popular.length === 0) && (
              <p className="text-muted-foreground col-span-3 text-center py-8">No resources yet. Be the first to contribute!</p>
            )}
          </div>
        )}
      </section>

      {/* Recent */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Recently Added</h2>
          </div>
        </div>
        {recentLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recent?.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </div>
        )}
      </section>
    </div>
  );
}
