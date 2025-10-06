import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface SentimentChartProps {
  refreshTrigger: number;
}

export const SentimentCharts = ({ refreshTrigger }: SentimentChartProps) => {
  const [chartData, setChartData] = useState<any[]>([]);
  const [avgConfidence, setAvgConfidence] = useState(0);

  useEffect(() => {
    fetchChartData();
  }, [refreshTrigger]);

  const fetchChartData = async () => {
    try {
      const { data, error } = await supabase
        .from("sentiment_analyses")
        .select("sentiment, confidence_score");

      if (error) throw error;

      const sentimentCounts = {
        positive: 0,
        negative: 0,
        neutral: 0,
      };

      let totalConfidence = 0;

      data?.forEach((item) => {
        sentimentCounts[item.sentiment as keyof typeof sentimentCounts]++;
        totalConfidence += Number(item.confidence_score);
      });

      const total = data?.length || 1;
      setAvgConfidence(totalConfidence / total);

      const formattedData = [
        { name: "Positive", value: sentimentCounts.positive, color: "hsl(142 71% 45%)" },
        { name: "Negative", value: sentimentCounts.negative, color: "hsl(0 84% 60%)" },
        { name: "Neutral", value: sentimentCounts.neutral, color: "hsl(220 9% 46%)" },
      ];

      setChartData(formattedData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
    }
  };

  const totalAnalyses = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="backdrop-blur-sm bg-card/80 shadow-lg border-border/50">
        <CardHeader>
          <CardTitle>Sentiment Distribution</CardTitle>
          <CardDescription>
            Breakdown of {totalAnalyses} total analyses
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                paddingAngle={4}
                minAngle={8}
                labelLine={true}
                label={({ cx, cy, midAngle, outerRadius, percent }) => {
                  const RADIAN = Math.PI / 180;
                  const radius = outerRadius + 28;
                  const x = cx + radius * Math.cos(-midAngle * RADIAN);
                  const y = cy + radius * Math.sin(-midAngle * RADIAN);
                  return (
                    <text 
                      x={x} 
                      y={y} 
                      fill="hsl(var(--foreground))" 
                      textAnchor={x > cx ? 'start' : 'end'} 
                      dominantBaseline="central"
                      className="text-sm font-medium"
                    >
                      {(percent * 100).toFixed(0)}%
                    </text>
                  );
                }}
                outerRadius={90}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="backdrop-blur-sm bg-card/80 shadow-lg border-border/50">
        <CardHeader>
          <CardTitle>Sentiment Counts</CardTitle>
          <CardDescription>
            Average confidence: {(avgConfidence * 100).toFixed(1)}%
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="hsl(217 91% 60%)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
