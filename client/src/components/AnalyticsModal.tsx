import { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAnalytics } from "@/hooks/useAnalytics";
import { Chart, registerables, ChartConfiguration } from "chart.js";

Chart.register(...registerables);

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AnalyticsModal({ isOpen, onClose }: AnalyticsModalProps) {
  const { data: analytics = [] } = useAnalytics(7);
  const emailVolumeRef = useRef<HTMLCanvasElement>(null);
  const sentimentRef = useRef<HTMLCanvasElement>(null);
  const emailVolumeChart = useRef<Chart | null>(null);
  const sentimentChart = useRef<Chart | null>(null);

  useEffect(() => {
    if (!isOpen || analytics.length === 0) return;

    // Cleanup existing charts
    if (emailVolumeChart.current) {
      emailVolumeChart.current.destroy();
    }
    if (sentimentChart.current) {
      sentimentChart.current.destroy();
    }

    // Email Volume Chart
    if (emailVolumeRef.current) {
      const ctx = emailVolumeRef.current.getContext('2d');
      if (ctx) {
        const labels = analytics.map(a => 
          new Date(a.date).toLocaleDateString('en-US', { weekday: 'short' })
        ).reverse();
        
        const data = analytics.map(a => a.totalEmails).reverse();

        const config: ChartConfiguration = {
          type: 'line',
          data: {
            labels,
            datasets: [{
              label: 'Emails Received',
              data,
              borderColor: 'hsl(221 83% 53%)',
              backgroundColor: 'hsla(221 83% 53% / 0.1)',
              tension: 0.4,
              fill: true,
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                grid: {
                  color: 'hsl(214.3 31.8% 91.4%)',
                }
              },
              x: {
                grid: {
                  color: 'hsl(214.3 31.8% 91.4%)',
                }
              }
            }
          }
        };

        emailVolumeChart.current = new Chart(ctx, config);
      }
    }

    // Sentiment Distribution Chart
    if (sentimentRef.current) {
      const ctx = sentimentRef.current.getContext('2d');
      if (ctx) {
        const latestAnalytics = analytics[0];
        const sentimentData = latestAnalytics?.sentimentDistribution || { positive: 0, neutral: 0, negative: 0 };

        const config: ChartConfiguration = {
          type: 'doughnut',
          data: {
            labels: ['Positive', 'Neutral', 'Negative'],
            datasets: [{
              data: [sentimentData.positive, sentimentData.neutral, sentimentData.negative],
              backgroundColor: [
                'hsl(142 71% 45%)',
                'hsl(210 40% 80%)',
                'hsl(0 84% 60%)'
              ],
              borderWidth: 0,
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  padding: 20,
                }
              }
            }
          }
        };

        sentimentChart.current = new Chart(ctx, config);
      }
    }

    return () => {
      if (emailVolumeChart.current) {
        emailVolumeChart.current.destroy();
      }
      if (sentimentChart.current) {
        sentimentChart.current.destroy();
      }
    };
  }, [isOpen, analytics]);

  const latestAnalytics = analytics[0];
  const previousAnalytics = analytics[1];

  const calculateImprovement = (current: number, previous: number) => {
    if (!previous) return 0;
    return ((current - previous) / previous * 100).toFixed(1);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="analytics-modal">
        <DialogHeader>
          <DialogTitle>Analytics Dashboard</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
          {/* Email Volume Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Email Volume (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <canvas ref={emailVolumeRef} data-testid="email-volume-chart"></canvas>
              </div>
            </CardContent>
          </Card>
          
          {/* Sentiment Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sentiment Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <canvas ref={sentimentRef} data-testid="sentiment-chart"></canvas>
              </div>
            </CardContent>
          </Card>
          
          {/* Response Time */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Average Response Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary mb-2" data-testid="avg-response-time">
                {latestAnalytics?.avgResponseTime || 0} min
              </div>
              <div className="text-sm text-muted-foreground">
                {previousAnalytics && latestAnalytics ? (
                  <>
                    {calculateImprovement(latestAnalytics.avgResponseTime, previousAnalytics.avgResponseTime)}% 
                    {latestAnalytics.avgResponseTime < previousAnalytics.avgResponseTime ? ' improvement' : ' increase'} 
                    from last week
                  </>
                ) : (
                  'No previous data available'
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Resolution Rate */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resolution Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 mb-2" data-testid="resolution-rate">
                {latestAnalytics && latestAnalytics.totalEmails > 0 
                  ? ((latestAnalytics.resolvedEmails / latestAnalytics.totalEmails) * 100).toFixed(1) 
                  : '0'
                }%
              </div>
              <div className="text-sm text-muted-foreground">
                {latestAnalytics?.resolvedEmails || 0} of {latestAnalytics?.totalEmails || 0} emails resolved
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
