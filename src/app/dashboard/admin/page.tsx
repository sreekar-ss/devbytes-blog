import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Users, Eye, Bot, Clock, ArrowLeft } from "lucide-react";
import { getAdminAnalytics, getBotTraffic } from "@/lib/analytics/queries";
import { StatsCard } from "@/components/analytics/stats-card";
import Link from "next/link";

export const metadata = {
  title: "Admin analytics",
  description: "Site-wide analytics and insights",
};

export default async function AdminAnalyticsPage() {
  const session = await auth();

  // Check if user is admin
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const user = session.user as { role?: string };
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  const analytics = await getAdminAnalytics(30);
  const botTraffic = await getBotTraffic(30);

  const busiestDay = Math.max(1, ...analytics.dailyViews.map((d) => d.views));

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Admin Analytics
        </h1>
        <p className="text-[var(--muted)]">
          Blog post views over the last 30 days. Visits by signed-in authors are not counted.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Views"
          value={analytics.views.toLocaleString()}
          subtitle="By people, bots excluded"
          icon={<Eye className="w-5 h-5" />}
        />
        <StatsCard
          title="Unique Readers"
          value={analytics.uniqueReaders.toLocaleString()}
          subtitle="Counted per browser"
          icon={<Users className="w-5 h-5" />}
        />
        <StatsCard
          title="Average Time"
          value={formatSeconds(analytics.avgTime)}
          subtitle="With the post on screen"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatsCard
          title="Bot Views"
          value={analytics.botViews.toLocaleString()}
          subtitle="Not included in views"
          icon={<Bot className="w-5 h-5" />}
        />
      </div>

      {/* Views per day */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight mb-4">Views per day</h2>
        <div className="glass-card p-6">
          <div className="flex items-end gap-1 h-32">
            {analytics.dailyViews.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.views} views`}
                className="flex-1 rounded-t bg-[var(--accent)]"
                style={{
                  height: `${(d.views / busiestDay) * 100}%`,
                  minHeight: 2,
                  opacity: d.views ? 1 : 0.25,
                }}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs font-mono text-[var(--muted)]">
            <span>{analytics.dailyViews[0]?.date}</span>
            <span>Busiest day: {Math.max(0, ...analytics.dailyViews.map((d) => d.views))}</span>
            <span>{analytics.dailyViews.at(-1)?.date} (UTC)</span>
          </div>
        </div>
      </div>

      {/* Top Posts */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight mb-4">Top Posts</h2>
        <div className="glass-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--surface)] border-b border-[var(--border)]">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold">Post</th>
                <th className="text-right px-6 py-3 text-sm font-semibold">Views</th>
                <th className="text-right px-6 py-3 text-sm font-semibold">Readers</th>
                <th className="text-right px-6 py-3 text-sm font-semibold">Avg. Time</th>
                <th className="text-right px-6 py-3 text-sm font-semibold">Avg. Scroll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {analytics.topPosts.map((post) => (
                  <tr key={post.postId} className="hover:bg-[var(--surface)] transition-colors">
                    <td className="px-6 py-4">
                      {post.postSlug ? (
                        <Link
                          href={`/blog/${post.postSlug}`}
                          className="font-medium hover:text-[var(--accent)] transition-colors"
                        >
                          {post.postTitle || "Untitled"}
                        </Link>
                      ) : (
                        <span className="font-medium">{post.postTitle || "Untitled"}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      {Number(post.views).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      {post.uniqueReaders.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-[var(--muted)]">
                      {formatSeconds(Math.round(Number(post.avgTime ?? 0)))}
                    </td>
                    <td className="px-6 py-4 text-right text-[var(--muted)]">
                      {Math.round(Number(post.avgScroll ?? 0))}%
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Where readers come from */}
      {analytics.topSources.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight mb-4">Where readers come from</h2>
          <div className="glass-card overflow-hidden">
            <table className="w-full">
              <thead className="bg-[var(--surface)] border-b border-[var(--border)]">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold">Source</th>
                  <th className="text-right px-6 py-3 text-sm font-semibold">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {analytics.topSources.map(({ source, views }) => (
                  <tr key={source} className="hover:bg-[var(--surface)] transition-colors">
                    <td className="px-6 py-4 font-mono text-sm break-all">{source}</td>
                    <td className="px-6 py-4 text-right font-mono">
                      {views.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bot Traffic Breakdown */}
      {botTraffic.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-4">Bot Traffic Breakdown</h2>
          <div className="glass-card overflow-hidden">
            <table className="w-full">
              <thead className="bg-[var(--surface)] border-b border-[var(--border)]">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold">User Agent</th>
                  <th className="text-right px-6 py-3 text-sm font-semibold">Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {botTraffic.slice(0, 10).map((bot, index) => (
                  <tr key={index} className="hover:bg-[var(--surface)] transition-colors">
                    <td className="px-6 py-4 font-mono text-xs truncate max-w-md">
                      {bot.userAgent}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      {Number(bot.count).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function formatSeconds(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
}
