import { useState } from "react";
import { Hero } from "@/components/Hero";
import { AnalysisInput } from "@/components/AnalysisInput";
import { SentimentResults } from "@/components/SentimentResults";
import { SentimentCharts } from "@/components/SentimentCharts";

const Index = () => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAnalysisComplete = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Hero />
      
      <main className="container mx-auto px-4 py-12 space-y-12">
        <AnalysisInput onAnalysisComplete={handleAnalysisComplete} />
        
        <SentimentCharts refreshTrigger={refreshTrigger} />
        
        <SentimentResults refreshTrigger={refreshTrigger} />
      </main>

      <footer className="border-t border-border/50 bg-card/50 backdrop-blur-sm mt-20">
        <div className="container mx-auto px-4 py-8">
          <p className="text-center text-sm text-muted-foreground">
            Powered by AI • Built with Lovable Cloud
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
