import { useState } from "react";
import { Upload, Brain, CheckCircle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useCreateResource,
  useCreateQuestion,
  useListTopics,
  useListSubjects,
  getListResourcesQueryKey,
  getListQuestionsQueryKey,
  getGetStatsOverviewQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface QuestionOption { optionText: string; isCorrect: boolean; }

export default function ContributePage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: subjects } = useListSubjects();
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const { data: topics } = useListTopics(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  );

  const createResource = useCreateResource();
  const createQuestion = useCreateQuestion();

  // Resource form
  const [rTitle, setRTitle] = useState("");
  const [rType, setRType] = useState("pdf");
  const [rTopicId, setRTopicId] = useState<number | null>(null);
  const [rFileUrl, setRFileUrl] = useState("");
  const [rDescription, setRDescription] = useState("");
  const [rTags, setRTags] = useState("");
  const [rUploaderName, setRUploaderName] = useState("");
  const [rSuccess, setRSuccess] = useState(false);

  // Question form
  const [qText, setQText] = useState("");
  const [qType, setQType] = useState("mcq");
  const [qDifficulty, setQDifficulty] = useState("medium");
  const [qExplanation, setQExplanation] = useState("");
  const [qTopicId, setQTopicId] = useState<number | null>(null);
  const [qUploaderName, setQUploaderName] = useState("");
  const [qOptions, setQOptions] = useState<QuestionOption[]>([
    { optionText: "", isCorrect: false },
    { optionText: "", isCorrect: false },
    { optionText: "", isCorrect: false },
    { optionText: "", isCorrect: false },
  ]);
  const [qSuccess, setQSuccess] = useState(false);

  const handleSubmitResource = () => {
    if (!rTitle.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    createResource.mutate({
      data: {
        title: rTitle.trim(),
        type: rType,
        topicId: rTopicId,
        fileUrl: rFileUrl.trim() || null,
        description: rDescription.trim() || null,
        tags: rTags.split(",").map((t) => t.trim()).filter(Boolean),
        uploaderName: rUploaderName.trim() || null,
      }
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListResourcesQueryKey() });
        qc.invalidateQueries({ queryKey: getGetStatsOverviewQueryKey() });
        setRSuccess(true);
        setRTitle(""); setRType("pdf"); setRTopicId(null); setRFileUrl(""); setRDescription(""); setRTags(""); setRUploaderName("");
        setTimeout(() => setRSuccess(false), 4000);
        toast({ title: "Resource submitted for review!" });
      },
      onError: () => toast({ title: "Failed to submit", variant: "destructive" }),
    });
  };

  const handleSubmitQuestion = () => {
    if (!qText.trim()) { toast({ title: "Question text is required", variant: "destructive" }); return; }
    const validOptions = qOptions.filter((o) => o.optionText.trim());
    createQuestion.mutate({
      data: {
        questionText: qText.trim(),
        questionType: qType,
        difficulty: qDifficulty,
        explanation: qExplanation.trim() || null,
        topicId: qTopicId,
        uploaderName: qUploaderName.trim() || null,
        options: qType === "mcq" ? validOptions : [],
      }
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListQuestionsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetStatsOverviewQueryKey() });
        setQSuccess(true);
        setQText(""); setQType("mcq"); setQDifficulty("medium"); setQExplanation(""); setQTopicId(null); setQUploaderName("");
        setQOptions([{ optionText: "", isCorrect: false }, { optionText: "", isCorrect: false }, { optionText: "", isCorrect: false }, { optionText: "", isCorrect: false }]);
        setTimeout(() => setQSuccess(false), 4000);
        toast({ title: "Question submitted for review!" });
      },
      onError: () => toast({ title: "Failed to submit", variant: "destructive" }),
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1">Contribute</h1>
        <p className="text-muted-foreground text-sm">Share notes, PDFs, or practice questions. All submissions go through moderation before being published.</p>
      </div>

      <Tabs defaultValue="resource">
        <TabsList className="w-full mb-6">
          <TabsTrigger value="resource" className="flex-1"><Upload className="w-4 h-4 mr-2" />Upload Resource</TabsTrigger>
          <TabsTrigger value="question" className="flex-1"><Brain className="w-4 h-4 mr-2" />Add Question</TabsTrigger>
        </TabsList>

        <TabsContent value="resource">
          {rSuccess ? (
            <div className="text-center py-10 bg-card border border-border rounded-xl">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h2 className="text-xl font-bold mb-1">Submitted for Review</h2>
              <p className="text-muted-foreground text-sm">Your resource is pending moderation.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="r-subject">Subject</Label>
                  <Select value={selectedSubjectId?.toString() ?? ""} onValueChange={(v) => { setSelectedSubjectId(v ? Number(v) : null); setRTopicId(null); }}>
                    <SelectTrigger id="r-subject" data-testid="select-subject-resource"><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects?.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-topic">Topic</Label>
                  <Select value={rTopicId?.toString() ?? ""} onValueChange={(v) => setRTopicId(v ? Number(v) : null)}>
                    <SelectTrigger id="r-topic" data-testid="select-topic-resource"><SelectValue placeholder="Select topic" /></SelectTrigger>
                    <SelectContent>
                      {topics?.map((t) => <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-title">Title *</Label>
                <Input id="r-title" value={rTitle} onChange={(e) => setRTitle(e.target.value)} placeholder="e.g. DBMS Normalization Notes" data-testid="input-resource-title" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={rType} onValueChange={setRType}>
                    <SelectTrigger data-testid="select-resource-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="note">Note</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="link">Link</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-name">Your Name</Label>
                  <Input id="r-name" value={rUploaderName} onChange={(e) => setRUploaderName(e.target.value)} placeholder="Optional" data-testid="input-uploader-name" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-url">File / Link URL</Label>
                <Input id="r-url" value={rFileUrl} onChange={(e) => setRFileUrl(e.target.value)} placeholder="https://..." data-testid="input-resource-url" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-desc">Description</Label>
                <Textarea id="r-desc" value={rDescription} onChange={(e) => setRDescription(e.target.value)} placeholder="Brief description of the content..." rows={3} data-testid="input-resource-description" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-tags">Tags</Label>
                <Input id="r-tags" value={rTags} onChange={(e) => setRTags(e.target.value)} placeholder="e.g. normalization, dbms, 3nf (comma-separated)" data-testid="input-resource-tags" />
                {rTags && (
                  <div className="flex gap-1 flex-wrap mt-1">
                    {rTags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                      <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <Button onClick={handleSubmitResource} disabled={createResource.isPending} className="w-full" data-testid="button-submit-resource">
                {createResource.isPending ? "Submitting..." : "Submit for Review"}
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="question">
          {qSuccess ? (
            <div className="text-center py-10 bg-card border border-border rounded-xl">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h2 className="text-xl font-bold mb-1">Submitted for Review</h2>
              <p className="text-muted-foreground text-sm">Your question is pending moderation.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Select value={selectedSubjectId?.toString() ?? ""} onValueChange={(v) => { setSelectedSubjectId(v ? Number(v) : null); setQTopicId(null); }}>
                    <SelectTrigger data-testid="select-subject-question"><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects?.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Topic</Label>
                  <Select value={qTopicId?.toString() ?? ""} onValueChange={(v) => setQTopicId(v ? Number(v) : null)}>
                    <SelectTrigger data-testid="select-topic-question"><SelectValue placeholder="Select topic" /></SelectTrigger>
                    <SelectContent>
                      {topics?.map((t) => <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-1 space-y-1.5">
                  <Label>Type</Label>
                  <Select value={qType} onValueChange={setQType}>
                    <SelectTrigger data-testid="select-question-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mcq">MCQ</SelectItem>
                      <SelectItem value="short">Short Answer</SelectItem>
                      <SelectItem value="theory">Theory</SelectItem>
                      <SelectItem value="previous-year">Previous Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 space-y-1.5">
                  <Label>Difficulty</Label>
                  <Select value={qDifficulty} onValueChange={setQDifficulty}>
                    <SelectTrigger data-testid="select-question-difficulty"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="q-name">Your Name</Label>
                  <Input id="q-name" value={qUploaderName} onChange={(e) => setQUploaderName(e.target.value)} placeholder="Optional" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q-text">Question *</Label>
                <Textarea id="q-text" value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Enter the question..." rows={3} data-testid="input-question-text" />
              </div>

              {qType === "mcq" && (
                <div className="space-y-2">
                  <Label>Options</Label>
                  {qOptions.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="flex items-center gap-2 w-20 shrink-0">
                        <Switch checked={opt.isCorrect} onCheckedChange={(v) => setQOptions(qOptions.map((o, j) => j === i ? { ...o, isCorrect: v } : v ? { ...o, isCorrect: false } : o))} id={`opt-${i}`} />
                        <Label htmlFor={`opt-${i}`} className="text-xs text-muted-foreground">{opt.isCorrect ? "Correct" : "Wrong"}</Label>
                      </div>
                      <Input value={opt.optionText} onChange={(e) => setQOptions(qOptions.map((o, j) => j === i ? { ...o, optionText: e.target.value } : o))} placeholder={`Option ${i + 1}`} data-testid={`input-option-${i}`} />
                      {qOptions.length > 2 && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setQOptions(qOptions.filter((_, j) => j !== i))}>
                          <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => setQOptions([...qOptions, { optionText: "", isCorrect: false }])}>
                    <Plus className="w-3.5 h-3.5 mr-1" />Add Option
                  </Button>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="q-explanation">Explanation</Label>
                <Textarea id="q-explanation" value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} placeholder="Explain the correct answer..." rows={2} data-testid="input-question-explanation" />
              </div>

              <Button onClick={handleSubmitQuestion} disabled={createQuestion.isPending} className="w-full" data-testid="button-submit-question">
                {createQuestion.isPending ? "Submitting..." : "Submit for Review"}
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
