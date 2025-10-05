-- Add user_id column to sentiment_analyses table
ALTER TABLE public.sentiment_analyses 
ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create index for better query performance
CREATE INDEX idx_sentiment_analyses_user_id ON public.sentiment_analyses(user_id);

-- Drop existing public policies
DROP POLICY IF EXISTS "Anyone can view analyses" ON public.sentiment_analyses;
DROP POLICY IF EXISTS "Anyone can insert analyses" ON public.sentiment_analyses;

-- Create user-based RLS policies
CREATE POLICY "Users can view their own analyses" 
ON public.sentiment_analyses 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own analyses" 
ON public.sentiment_analyses 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analyses" 
ON public.sentiment_analyses 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);