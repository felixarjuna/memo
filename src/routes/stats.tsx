import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
	BarChart3,
	BookOpen,
	Flame,
	Target,
	Clock,
	Sun,
	Moon,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { BottomNav } from "@/components/bottom-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
	Progress,
	ProgressTrack,
	ProgressIndicator,
} from "@/components/ui/progress";
import { STATES } from "@/lib/questions";
import { loadAppData, getOverallStats, getSelectedState } from "@/lib/storage";
import type { SessionRecord } from "@/lib/storage";

export const Route = createFileRoute("/stats")({ component: StatsPage });

function formatDuration(ms: number): string {
	const s = Math.floor(ms / 1000);
	if (s < 60) return `${s}s`;
	const m = Math.floor(s / 60);
	const rem = s % 60;
	return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

function formatRelativeDate(ts: number): string {
	const now = Date.now();
	const diff = now - ts;
	const m = Math.floor(diff / 60000);
	if (m < 1) return "gerade eben";
	if (m < 60) return `vor ${m} Min.`;
	const h = Math.floor(m / 60);
	if (h < 24) return `vor ${h} Std.`;
	const d = Math.floor(h / 24);
	if (d === 1) return "gestern";
	if (d < 7) return `vor ${d} Tagen`;
	return new Date(ts).toLocaleDateString("de-DE", {
		day: "numeric",
		month: "short",
	});
}

interface Stats {
	totalStudied: number;
	accuracy: number;
	streak: number;
	dueToday: number;
}

interface StateProgress {
	id: string;
	name: string;
	emoji: string;
	studied: number;
	total: number;
}

function StatsPage() {
	const navigate = useNavigate();
	const { theme, setTheme } = useTheme();
	const isDark = theme === "dark";
	const [stats, setStats] = useState<Stats>({
		totalStudied: 0,
		accuracy: 0,
		streak: 0,
		dueToday: 0,
	});
	const [sessions, setSessions] = useState<SessionRecord[]>([]);
	const [stateProgress, setStateProgress] = useState<StateProgress[]>([]);
	const [resumeStateId, setResumeStateId] = useState<string | null>(null);

	useEffect(() => {
		const data = loadAppData();
		setStats(getOverallStats());
		setSessions(data.sessions);
		setResumeStateId(getSelectedState());

		const progress: StateProgress[] = STATES.map((state) => {
			const total = 300 + (state.stateEnd - state.stateStart);
			let studied = 0;
			for (let qn = 1; qn <= 300; qn++) {
				const card = data.cards[qn];
				if (card && card.reps > 0) studied++;
			}
			for (let qn = state.stateStart + 1; qn <= state.stateEnd; qn++) {
				const card = data.cards[qn];
				if (card && card.reps > 0) studied++;
			}
			return {
				id: state.id,
				name: state.name,
				emoji: state.emoji,
				studied,
				total,
			};
		});
		setStateProgress(progress);
	}, []);

	const resumeState = STATES.find((s) => s.id === resumeStateId);

	return (
		<div className="flex min-h-svh flex-col">
			<header className="sticky top-0 z-10 border-b bg-background/95 px-4 py-4 backdrop-blur">
				<div className="mx-auto flex max-w-lg items-center justify-between">
					<div>
						<h1 className="text-lg font-semibold tracking-tight">
							Statistiken
						</h1>
						<p className="text-xs text-muted-foreground">
							Dein Lernfortschritt
						</p>
					</div>
					<button
						onClick={() => setTheme(isDark ? "light" : "dark")}
						aria-label={
							isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"
						}
						className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						{isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
					</button>
				</div>
			</header>

			<main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
				<div className="mx-auto flex max-w-lg flex-col gap-4">
					{/* Summary stat cards */}
					<div className="grid grid-cols-2 gap-3">
						{[
							{ icon: BookOpen, value: stats.totalStudied, label: "Gelernt" },
							{
								icon: Target,
								value: `${stats.accuracy}%`,
								label: "Genauigkeit",
							},
							{ icon: Flame, value: stats.streak, label: "Tage Streak" },
							{ icon: Clock, value: stats.dueToday, label: "Heute fällig" },
						].map(({ icon: Icon, value, label }) => (
							<Card key={label} size="sm">
								<CardContent className="flex items-center gap-3">
									<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
										<Icon className="size-4 text-muted-foreground" />
									</div>
									<div>
										<p className="text-lg font-bold leading-none tabular-nums">
											{value}
										</p>
										<p className="text-[10px] text-muted-foreground">{label}</p>
									</div>
								</CardContent>
							</Card>
						))}
					</div>

					{/* CTA — only shown when a state is selected and cards are due */}
					{stats.dueToday > 0 && resumeState && resumeStateId && (
						<Card>
							<CardContent className="flex items-center gap-4">
								<span className="text-3xl leading-none">
									{resumeState.emoji}
								</span>
								<div className="min-w-0 flex-1">
									<p className="text-sm font-medium">
										{stats.dueToday} Karte{stats.dueToday !== 1 ? "n" : ""}{" "}
										fällig
									</p>
									<p className="truncate text-xs text-muted-foreground">
										{resumeState.name}
									</p>
								</div>
								<Button
									size="sm"
									onClick={() =>
										navigate({
											to: "/study/$stateId",
											params: { stateId: resumeStateId },
										})
									}
								>
									Lernen
								</Button>
							</CardContent>
						</Card>
					)}

					{/* Per-state progress */}
					<Card>
						<CardHeader className="border-b">
							<CardTitle>Fortschritt pro Bundesland</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-3">
							{stateProgress.map((sp, i) => {
								const pct = Math.round((sp.studied / sp.total) * 100);
								return (
									<div key={sp.id}>
										{i > 0 && <Separator className="mb-3" />}
										<Link
											to="/study/$stateId"
											params={{ stateId: sp.id }}
											className="block"
										>
											<div className="flex items-center gap-2">
												<span className="text-base leading-none">
													{sp.emoji}
												</span>
												<span className="min-w-0 flex-1 truncate text-xs font-medium">
													{sp.name}
												</span>
												<span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
													{sp.studied}/{sp.total}
												</span>
											</div>
											<Progress
												value={pct}
												className="mt-1.5 gap-0"
												aria-label={`${pct}%`}
											>
												<ProgressTrack className="h-1.5">
													<ProgressIndicator />
												</ProgressTrack>
											</Progress>
										</Link>
									</div>
								);
							})}
						</CardContent>
					</Card>

					{/* Recent sessions */}
					{sessions.length > 0 && (
						<Card>
							<CardHeader className="border-b">
								<CardTitle>Letzte Sitzungen</CardTitle>
							</CardHeader>
							<CardContent className="flex flex-col gap-0">
								{sessions.slice(0, 10).map((session, i) => {
									const acc =
										session.total > 0
											? Math.round((session.correct / session.total) * 100)
											: 0;
									const state = STATES.find((s) => s.id === session.stateId);
									return (
										<div key={session.id}>
											{i > 0 && <Separator className="my-2" />}
											<div className="flex items-center gap-3">
												<span className="text-base leading-none">
													{state?.emoji ?? "📋"}
												</span>
												<div className="min-w-0 flex-1">
													<p className="truncate text-xs font-medium">
														{session.stateName}
													</p>
													<p className="text-[10px] text-muted-foreground">
														{formatRelativeDate(session.date)} ·{" "}
														{formatDuration(session.duration)}
													</p>
												</div>
												<div className="text-right">
													<Badge
														variant={
															acc >= 80
																? "default"
																: acc >= 60
																	? "secondary"
																	: "outline"
														}
														className="text-[10px]"
													>
														{acc}%
													</Badge>
													<p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
														{session.correct}/{session.total}
													</p>
												</div>
											</div>
										</div>
									);
								})}
							</CardContent>
						</Card>
					)}

					{sessions.length === 0 && stats.totalStudied === 0 && (
						<div className="flex flex-col items-center gap-3 py-12 text-center">
							<BarChart3 className="size-10 text-muted-foreground/40" />
							<p className="text-sm font-medium">Noch keine Daten</p>
							<p className="text-xs text-muted-foreground">
								Starte eine Lernsitzung, um Statistiken zu sehen.
							</p>
						</div>
					)}
				</div>
			</main>

			<BottomNav active="stats" />
		</div>
	);
}
