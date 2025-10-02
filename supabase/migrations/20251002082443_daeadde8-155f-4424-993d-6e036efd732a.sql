-- Create sentiment analyses table
CREATE TABLE IF NOT EXISTS public.sentiment_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  text_content TEXT NOT NULL,
  sentiment VARCHAR(20) NOT NULL CHECK (sentiment IN ('positive', 'negative', 'neutral')),
  confidence_score DECIMAL(5,4) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  keywords JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_sentiment_analyses_sentiment ON public.sentiment_analyses(sentiment);
CREATE INDEX idx_sentiment_analyses_created_at ON public.sentiment_analyses(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.sentiment_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since this is a demo/analysis tool)
CREATE POLICY "Anyone can view analyses"
  ON public.sentiment_analyses
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert analyses"
  ON public.sentiment_analyses
  FOR INSERT
  WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_sentiment_analyses_updated_at
  BEFORE UPDATE ON public.sentiment_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();