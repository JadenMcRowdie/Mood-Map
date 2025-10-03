import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Loader2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AnalysisInputProps {
  onAnalysisComplete: () => void;
}

export const AnalysisInput = ({ onAnalysisComplete }: AnalysisInputProps) => {
  const [text, setText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isParsingDocument, setIsParsingDocument] = useState(false);
  const { toast } = useToast();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    
    // Handle text files directly
    if (fileName.endsWith('.txt') || fileName.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setText(content);
      };
      reader.readAsText(file);
      return;
    }

    // Handle PDF and Word documents through edge function
    if (fileName.endsWith('.pdf') || fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
      setIsParsingDocument(true);
      try {
        const formData = new FormData();
        formData.append('file', file);

        const { data, error } = await supabase.functions.invoke('parse-document', {
          body: formData,
        });

        if (error) throw error;

        if (data?.success && data?.text) {
          setText(data.text);
          toast({
            title: "Document Parsed",
            description: `Extracted ${data.extractedLength} characters from ${data.fileName}`,
          });
        } else {
          throw new Error(data?.error || "Failed to parse document");
        }
      } catch (error) {
        console.error("Document parsing error:", error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to parse document. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsParsingDocument(false);
        // Reset file input
        event.target.value = '';
      }
      return;
    }

    // Unsupported file type
    toast({
      title: "Unsupported File",
      description: "Please upload a .txt, .csv, .pdf, .doc, or .docx file",
      variant: "destructive",
    });
    event.target.value = '';
  };

  const analyzeSentiment = async () => {
    if (!text.trim()) {
      toast({
        title: "Error",
        description: "Please enter some text to analyze",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-sentiment", {
        body: { text: text.trim() },
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Sentiment analysis completed successfully!",
      });

      setText("");
      onAnalysisComplete();
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Error",
        description: "Failed to analyze sentiment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleBatchAnalysis = async () => {
    const texts = text.split("\n").filter(t => t.trim());
    if (texts.length === 0) return;

    setIsAnalyzing(true);
    try {
      const promises = texts.map(t => 
        supabase.functions.invoke("analyze-sentiment", {
          body: { text: t.trim() },
        })
      );

      await Promise.all(promises);

      toast({
        title: "Success",
        description: `Analyzed ${texts.length} texts successfully!`,
      });

      setText("");
      onAnalysisComplete();
    } catch (error) {
      console.error("Batch analysis error:", error);
      toast({
        title: "Error",
        description: "Failed to analyze some texts. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card id="analyze" className="backdrop-blur-sm bg-card/80 shadow-lg border-border/50">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Analyze Text</CardTitle>
        <CardDescription>
          Enter text directly or upload a file (TXT, CSV, PDF, Word) for sentiment analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            placeholder="Enter text to analyze sentiment... (For batch processing, separate texts with line breaks)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[200px] resize-none"
          />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{text.length} characters</span>
            {text.split("\n").filter(t => t.trim()).length > 1 && (
              <span>• {text.split("\n").filter(t => t.trim()).length} texts</span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={analyzeSentiment}
            disabled={isAnalyzing || !text.trim()}
            className="flex-1"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Analyze Single Text
              </>
            )}
          </Button>

          {text.split("\n").filter(t => t.trim()).length > 1 && (
            <Button
              onClick={handleBatchAnalysis}
              disabled={isAnalyzing}
              variant="secondary"
              className="flex-1"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Batch Analyze ({text.split("\n").filter(t => t.trim()).length})
                </>
              )}
            </Button>
          )}

          <label htmlFor="file-upload">
            <Button 
              variant="outline" 
              className="w-full sm:w-auto" 
              disabled={isParsingDocument}
              asChild
            >
              <span>
                {isParsingDocument ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Parsing...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Document
                  </>
                )}
              </span>
            </Button>
          </label>
          <input
            id="file-upload"
            type="file"
            accept=".txt,.csv,.pdf,.doc,.docx"
            onChange={handleFileUpload}
            className="hidden"
            disabled={isParsingDocument}
          />
        </div>
      </CardContent>
    </Card>
  );
};
