import { useState } from "react";
import { Link, useParams } from "wouter";
import { ChevronRight, ChevronLeft, CheckCircle, XCircle, Brain, Trophy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  useGetTopic,
  useListQuestions,
  useAttemptQuestion,
  getGetTopicQueryKey,
  getListQuestionsQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const difficultyColors: Record<string, string> = {
  easy: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  hard: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export default function PracticePage() {
  const { topicId } = useParams<{ topicId: string }>();
  const tid = Number(topicId);
  const { toast } = useToast();

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [result, setResult] = useState<{ isCorrect: boolean; explanation: string | null; correctOptionId: number | null } | null>(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<Set<number>>(new Set());
  const [finished, setFinished] = useState(false);

  const { data: topic } = useGetTopic(tid, { query: { enabled: !!tid, queryKey: getGetTopicQueryKey(tid) } });
  const { data: questions, isLoading } = useListQuestions(
    { topicId: tid, status: "approved" },
    { query: { enabled: !!tid, queryKey: getListQuestionsQueryKey({ topicId: tid, status: "approved" }) } }
  );
  const attempt = useAttemptQuestion();

  const currentQ = questions?.[currentIdx];

  const handleSubmit = () => {
    if (!currentQ || selectedOptionId === null) return;
    attempt.mutate({ id: currentQ.id, data: { selectedOptionId } }, {
      onSuccess: (res) => {
        setResult(res);
        if (res.isCorrect) setScore((s) => s + 1);
        setAnswered((prev) => new Set([...prev, currentQ.id]));
      },
      onError: () => toast({ title: "Error submitting answer", variant: "destructive" }),
    });
  };

  const handleNext = () => {
    if (!questions) return;
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIdx(currentIdx + 1);
      setSelectedOptionId(null);
      setResult(null);
    }
  };

  const handleReset = () => {
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setResult(null);
    setScore(0);
    setAnswered(new Set());
    setFinished(false);
  };

  if (isLoading) return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );

  if (!questions || questions.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <Brain className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-40" />
      <h2 className="text-xl font-bold mb-2">No questions available</h2>
      <p className="text-muted-foreground mb-6">There are no approved questions for this topic yet.</p>
      <Button asChild variant="outline">
        <Link href="/contribute">Add Questions</Link>
      </Button>
    </div>
  );

  if (finished) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <Trophy className="w-16 h-16 mx-auto mb-4 text-amber-500" />
      <h2 className="text-3xl font-bold mb-2">Practice Complete!</h2>
      <p className="text-muted-foreground mb-6">{topic?.name}</p>
      <div className="bg-card border border-border rounded-2xl p-8 mb-6 inline-block">
        <p className="text-5xl font-bold font-mono text-primary">{score}/{questions.length}</p>
        <p className="text-muted-foreground mt-1">correct answers</p>
        <p className="text-2xl font-bold mt-3">{Math.round((score / questions.length) * 100)}%</p>
      </div>
      <div className="flex items-center justify-center gap-3">
        <Button onClick={handleReset} data-testid="button-retry-practice">
          <RotateCcw className="w-4 h-4 mr-2" />
          Try Again
        </Button>
        <Button asChild variant="outline">
          <Link href={`/topic/${tid}`}>Back to Topic</Link>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-4">
        {topic?.subjectName && <><Link href="/browse" className="hover:text-foreground">{topic.subjectName}</Link><ChevronRight className="w-3.5 h-3.5" /></>}
        <Link href={`/topic/${tid}`} className="hover:text-foreground">{topic?.name}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">Practice</span>
      </nav>

      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Practice Mode</h1>
        <span className="text-sm text-muted-foreground font-mono">Score: {score}/{answered.size}</span>
      </div>

      <Progress value={((currentIdx) / questions.length) * 100} className="mb-6 h-2" />

      {currentQ && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <Badge variant="secondary" className="font-mono">{currentIdx + 1} / {questions.length}</Badge>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColors[currentQ.difficulty] ?? difficultyColors.medium}`}>{currentQ.difficulty}</span>
          </div>

          <p className="text-base font-medium mb-6 leading-relaxed">{currentQ.questionText}</p>

          {currentQ.options.length > 0 ? (
            <div className="space-y-2 mb-6">
              {currentQ.options.map((opt) => {
                let optClass = "border border-border hover:border-primary/50 hover:bg-primary/5";
                if (result) {
                  if (opt.id === result.correctOptionId) optClass = "border-2 border-green-500 bg-green-50 dark:bg-green-900/20";
                  else if (opt.id === selectedOptionId && !result.isCorrect) optClass = "border-2 border-red-500 bg-red-50 dark:bg-red-900/20";
                  else optClass = "border border-border opacity-60";
                } else if (opt.id === selectedOptionId) {
                  optClass = "border-2 border-primary bg-primary/10";
                }
                return (
                  <button
                    key={opt.id}
                    disabled={!!result}
                    onClick={() => setSelectedOptionId(opt.id)}
                    className={cn("w-full text-left rounded-xl p-3 text-sm font-medium transition-all", optClass)}
                    data-testid={`option-${opt.id}`}
                  >
                    <div className="flex items-center gap-2">
                      {result && opt.id === result.correctOptionId && <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />}
                      {result && opt.id === selectedOptionId && !result.isCorrect && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                      {opt.optionText}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bg-muted/50 rounded-xl p-4 mb-6 text-sm text-muted-foreground">
              Short answer / theory question
            </div>
          )}

          {result && result.explanation && (
            <div className={cn("rounded-xl p-4 mb-4 text-sm", result.isCorrect ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800" : "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800")}>
              <p className="font-medium mb-1 flex items-center gap-2">
                {result.isCorrect ? <CheckCircle className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-amber-600" />}
                {result.isCorrect ? "Correct!" : "Explanation"}
              </p>
              <p className="text-muted-foreground">{result.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <Button variant="ghost" disabled={currentIdx === 0} onClick={() => { setCurrentIdx(currentIdx - 1); setSelectedOptionId(null); setResult(null); }}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>

            {!result ? (
              <Button disabled={selectedOptionId === null || attempt.isPending} onClick={handleSubmit} data-testid="button-submit-answer">
                {attempt.isPending ? "Checking..." : "Submit Answer"}
              </Button>
            ) : (
              <Button onClick={handleNext} data-testid="button-next-question">
                {currentIdx + 1 >= questions.length ? "See Results" : "Next"} <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
