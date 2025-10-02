import { ArrowRight, Sparkles } from "lucide-react";

export const Hero = () => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-emerald-50 px-6 py-20 sm:px-12 sm:py-32">
      <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10" />
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 mb-6 backdrop-blur-sm border border-primary/20">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">AI-Powered Analysis</span>
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 bg-clip-text text-transparent bg-gradient-to-r from-primary to-emerald-600">
            Sentiment Analysis
            <br />
            <span className="text-foreground">Dashboard</span>
          </h1>
          <p className="text-xl sm:text-2xl text-muted-foreground mb-8 max-w-3xl">
            Understand the emotional tone in your text data with advanced AI. 
            Analyze customer reviews, social media posts, and more with confidence scoring and keyword extraction.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="#analyze" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 text-base font-semibold text-primary-foreground shadow-lg hover:bg-primary/90 transition-all hover:scale-105">
              Start Analyzing
              <ArrowRight className="h-5 w-5" />
            </a>
            <a href="#results" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-foreground shadow-md hover:shadow-lg transition-all border border-border">
              View Results
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
