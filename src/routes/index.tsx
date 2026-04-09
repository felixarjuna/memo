import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Sun, Moon, CheckCircle2 } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
	Progress,
	ProgressTrack,
	ProgressIndicator,
} from "@/components/ui/progress";
import { STATES } from "@/lib/questions";
import { loadAppData, getSelectedState, setSelectedState } from "@/lib/storage";
import type { CardState } from "@/lib/srs";
import { Button } from "@/components/ui/button";
import React from "react";

export const Route = createFileRoute("/")({
	validateSearch: (search: Record<string, unknown>) => ({
		change: search.change === "true",
	}),
	component: IndexPage,
});

interface StateStats {
	studied: number;
	due: number;
	total: number;
}

function computeStateStats(
	cards: Record<number, CardState>,
	stateStart: number,
	stateEnd: number,
): StateStats {
	const total = 300 + (stateEnd - stateStart);
	const now = Date.now();
	let studied = 0;
	let due = 0;

	for (let qn = 1; qn <= 300; qn++) {
		const card = cards[qn];
		if (card && card.reps > 0) {
			studied++;
			if (now >= card.dueDate) due++;
		} else {
			due++;
		}
	}
	for (let qn = stateStart + 1; qn <= stateEnd; qn++) {
		const card = cards[qn];
		if (card && card.reps > 0) {
			studied++;
			if (now >= card.dueDate) due++;
		} else {
			due++;
		}
	}

	return { studied, due, total };
}

function IndexPage() {
	const { change } = Route.useSearch();
	const navigate = useNavigate();
	const { theme, setTheme } = useTheme();
	const isDark = theme === "dark";
	const [status, setStatus] = useState<"checking" | "select">("checking");
	const [currentStateId, setCurrentStateId] = useState<string | null>(null);
	const [statsMap, setStatsMap] = useState<Record<string, StateStats>>({});

	React.useEffect(() => {
		const selected = getSelectedState();
		setCurrentStateId(selected);

		if (!change && selected) {
			navigate({
				to: "/study/$stateId",
				params: { stateId: selected },
				replace: true,
			});
			return;
		}

		const data = loadAppData();
		const map: Record<string, StateStats> = {};
		for (const state of STATES) {
			map[state.id] = computeStateStats(
				data.cards,
				state.stateStart,
				state.stateEnd,
			);
		}
		setStatsMap(map);
		setStatus("select");
	}, [change, navigate]);

	if (status === "checking") return null;

	const handleSelect = (stateId: string) => {
		setSelectedState(stateId);
		navigate({ to: "/study/$stateId", params: { stateId } });
	};

	return (
		<div className="flex min-h-svh flex-col">
			<header className="sticky top-0 z-10 border-b bg-background/95 px-4 py-4 backdrop-blur">
				<div className="mx-auto flex max-w-lg items-center justify-between">
					<div>
						<h1 className="text-lg font-semibold tracking-tight">
							{change ? "Bundesland ändern" : "Willkommen!"}
						</h1>
						<p className="text-xs text-muted-foreground">
							{change
								? "Wähle ein neues Bundesland"
								: "Für welches Bundesland lernst du?"}
						</p>
					</div>
					<Button
						variant={"outline"}
						onClick={() => setTheme(isDark ? "light" : "dark")}
						aria-label={
							isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"
						}
						className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						{isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
					</Button>
				</div>
			</header>

			<main className="flex-1 overflow-y-auto px-4 py-4 pb-8">
				<div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
					{STATES.map((state) => {
						const stats = statsMap[state.id];
						const progress = stats
							? Math.round((stats.studied / stats.total) * 100)
							: 0;
						const dueCount = stats?.due ?? 0;
						const isCurrent = state.id === currentStateId;

						return (
							<Button
								key={state.id}
								onClick={() => handleSelect(state.id)}
								className="block h-auto w-full p-0 text-left bg-transparent border-0 shadow-none hover:bg-transparent"
							>
								<Card
									size="sm"
									className={cn(
										"cursor-pointer transition-all active:scale-95",
										isCurrent
											? "ring-2 ring-foreground"
											: "hover:ring-foreground/20",
									)}
								>
									<CardContent className="flex flex-col gap-2">
										<div className="flex items-start justify-between">
											<span className="text-2xl leading-none">
												{state.emoji}
											</span>
											<div className="flex items-center gap-1">
												{isCurrent && (
													<CheckCircle2 className="size-3.5 text-foreground" />
												)}
												{dueCount > 0 && !isCurrent && (
													<Badge variant="secondary" className="text-[10px]">
														{dueCount > 99 ? "99+" : dueCount}
													</Badge>
												)}
											</div>
										</div>
										<div>
											<p className="truncate text-xs font-medium leading-tight">
												{state.name}
											</p>
											<p className="text-[10px] text-muted-foreground">
												{stats
													? `${stats.studied}/${stats.total} gelernt`
													: "—"}
											</p>
										</div>
										<Progress
											value={progress}
											className="gap-0"
											aria-label={`${progress}% gelernt`}
										>
											<ProgressTrack className="h-1">
												<ProgressIndicator />
											</ProgressTrack>
										</Progress>
									</CardContent>
								</Card>
							</Button>
						);
					})}
				</div>
			</main>
		</div>
	);
}

function cn(...classes: (string | boolean | undefined)[]) {
	return classes.filter(Boolean).join(" ");
}
