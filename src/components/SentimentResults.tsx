import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp, TrendingDown, Minus, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface SentimentAnalysis {
  id: string;
  text_content: string;
  sentiment: string;
  confidence_score: number;
  keywords: any;
  created_at: string;
}

interface SentimentResultsProps {
  refreshTrigger: number;
}

export const SentimentResults = ({ refreshTrigger }: SentimentResultsProps) => {
  const [analyses, setAnalyses] = useState<SentimentAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAnalyses();
  }, [refreshTrigger]);

  const fetchAnalyses = async () => {
    try {
      const { data, error } = await supabase
        .from("sentiment_analyses")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      setAnalyses(data || []);
    } catch (error) {
      console.error("Error fetching analyses:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case "positive":
        return <TrendingUp className="h-4 w-4" />;
      case "negative":
        return <TrendingDown className="h-4 w-4" />;
      default:
        return <Minus className="h-4 w-4" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case "positive":
        return "bg-success/10 text-success border-success/20";
      case "negative":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-neutral/10 text-neutral border-neutral/20";
    }
  };

  const exportToCSV = () => {
    const headers = ["Text", "Sentiment", "Confidence", "Keywords", "Date"];
    const rows = analyses.map(a => [
      `"${a.text_content.replace(/"/g, '""')}"`,
      a.sentiment,
      a.confidence_score,
      `"${Array.isArray(a.keywords) ? a.keywords.join(", ") : ""}"`,
      new Date(a.created_at).toLocaleString(),
    ]);

    const csv = [headers, ...rows].map(row => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sentiment-analysis-${Date.now()}.csv`;
    a.click();
  };

  const exportToJSON = () => {
    const json = JSON.stringify(analyses, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sentiment-analysis-${Date.now()}.json`;
    a.click();
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(18);
    doc.text("Sentiment Analysis Report", 14, 20);
    
    // Add date
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
    
    // Prepare table data
    const tableData = analyses.map(a => [
      a.text_content.substring(0, 100) + (a.text_content.length > 100 ? "..." : ""),
      a.sentiment,
      `${(a.confidence_score * 100).toFixed(1)}%`,
      Array.isArray(a.keywords) ? a.keywords.slice(0, 3).join(", ") : "",
      new Date(a.created_at).toLocaleDateString(),
    ]);
    
    // Add table
    autoTable(doc, {
      head: [["Text", "Sentiment", "Confidence", "Keywords", "Date"]],
      body: tableData,
      startY: 35,
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [99, 102, 241] },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 25 },
        2: { cellWidth: 25 },
        3: { cellWidth: 40 },
        4: { cellWidth: 25 },
      },
    });
    
    doc.save(`sentiment-analysis-${Date.now()}.pdf`);
  };

  if (isLoading) {
    return (
      <Card id="results" className="backdrop-blur-sm bg-card/80 shadow-lg border-border/50">
        <CardHeader>
          <CardTitle>Recent Analyses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="results" className="backdrop-blur-sm bg-card/80 shadow-lg border-border/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold">Recent Analyses</CardTitle>
            <CardDescription>
              {analyses.length} sentiment analyses performed
            </CardDescription>
          </div>
          {analyses.length > 0 && (
            <div className="flex gap-2">
              <Button onClick={exportToPDF} variant="outline" size="sm">
                <FileText className="mr-2 h-4 w-4" />
                PDF
              </Button>
              <Button onClick={exportToCSV} variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                CSV
              </Button>
              <Button onClick={exportToJSON} variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                JSON
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {analyses.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No analyses yet. Start by analyzing some text above!
          </div>
        ) : (
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-4">
              {analyses.map((analysis) => (
                <Card key={analysis.id} className="border-border/50">
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm text-foreground flex-1">
                          {analysis.text_content}
                        </p>
                        <Badge className={getSentimentColor(analysis.sentiment)}>
                          <span className="flex items-center gap-1">
                            {getSentimentIcon(analysis.sentiment)}
                            {analysis.sentiment}
                          </span>
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="font-medium">
                          Confidence: {(analysis.confidence_score * 100).toFixed(1)}%
                        </span>
                        <span>•</span>
                        <span>{new Date(analysis.created_at).toLocaleString()}</span>
                      </div>

                      {Array.isArray(analysis.keywords) && analysis.keywords.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {analysis.keywords.map((keyword: string, idx: number) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};
