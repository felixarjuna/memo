import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	RotateCcw,
	CheckCircle2,
	XCircle,
	ImageIcon,
	Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
	Progress,
	ProgressTrack,
	ProgressIndicator,
} from "@/components/ui/progress";
import { BottomNav } from "@/components/bottom-nav";
import {
	getStateById,
	getQuestionsForState,
	formatOption,
} from "@/lib/questions";
import { useStudySession } from "@/hooks/useStudySession";
import type { Rating } from "@/lib/srs";

export const Route = createFileRoute("/study/$stateId")({
	component: StudyPage,
});

function StudyPage() {
	const { stateId } = Route.useParams();
	const navigate = useNavigate();
	const state = getStateById(stateId);

	if (!state) {
		return (
			<div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
				<p className="text-muted-foreground">Bundesland nicht gefunden.</p>
				<Button
					variant="outline"
					onClick={() => navigate({ to: "/", search: { change: false } })}
				>
					Zurück
				</Button>
			</div>
		);
	}

	const questions = getQuestionsForState(stateId);
	return (
		<StudySession
			stateId={stateId}
			stateName={state.name}
			stateEmoji={state.emoji}
			questions={questions}
		/>
	);
}

function StudySession({
	stateId,
	stateName,
	stateEmoji,
	questions,
}: {
	stateId: string;
	stateName: string;
	stateEmoji: string;
	questions: ReturnType<typeof getQuestionsForState>;
}) {
	const navigate = useNavigate();
	const session = useStudySession(questions, stateId, stateName);

	if (session.done) {
		return (
			<CompletionScreen
				correct={session.correct}
				total={session.totalCards}
				stateName={stateName}
				stateEmoji={stateEmoji}
				onRestart={() =>
					navigate({ to: "/study/$stateId", params: { stateId } })
				}
				onStats={() => navigate({ to: "/stats" })}
			/>
		);
	}

	if (!session.current) {
		return (
			<div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 pb-24">
				<CheckCircle2 className="size-12 text-muted-foreground" />
				<div className="text-center">
					<p className="font-medium">Keine Karten fällig</p>
					<p className="text-sm text-muted-foreground">Komm später wieder!</p>
				</div>
				<Button variant="outline" onClick={() => navigate({ to: "/stats" })}>
					Zu den Statistiken
				</Button>
				<BottomNav active="study" />
			</div>
		);
	}

	return (
		<div className="flex min-h-svh flex-col">
			<header className="flex items-center gap-3 border-b px-4 py-3">
				<Link
					to="/"
					search={{ change: true }}
					className="flex min-w-0 flex-1 items-center gap-2"
				>
					<span className="text-base leading-none">{stateEmoji}</span>
					<p className="truncate text-xs font-medium">{stateName}</p>
					<Settings2 className="size-3 shrink-0 text-muted-foreground" />
				</Link>
				<span className="shrink-0 text-xs tabular-nums text-muted-foreground">
					{session.questionPosition} / {session.totalQuestions}
				</span>
			</header>

			<Progress value={session.progress} className="gap-0 rounded-none">
				<ProgressTrack className="h-1 rounded-none bg-muted">
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>

			<main className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pb-24">
				{session.isImage && (
					<div className="flex items-center gap-1.5 text-xs text-muted-foreground">
						<ImageIcon className="size-3" />
						<span>Bildfrage – Bilder im BAMF-Fragenkatalog beachten</span>
					</div>
				)}

				<div className="rounded-none bg-muted/50 p-4 ring-1 ring-foreground/10">
					<p className="text-sm font-medium leading-relaxed">
						{session.current.question}
					</p>
				</div>

				<div className="flex flex-col gap-2">
					{session.current.options.map((option) => {
						const isSelected = session.selected === option;
						const isCorrectOption = option === session.current!.answer;
						const label = formatOption(option, session.isImage);

						let optionClass = "ring-foreground/10 bg-card text-card-foreground";
						if (session.revealed) {
							if (isCorrectOption) {
								optionClass =
									"ring-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400";
							} else if (isSelected) {
								optionClass =
									"ring-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400";
							} else {
								optionClass =
									"ring-foreground/10 bg-card text-muted-foreground opacity-50";
							}
						}

						return (
							<Button
								key={option}
								onClick={() => session.selectAnswer(option)}
								disabled={session.revealed}
								className={cn(
									"flex h-auto w-full items-center gap-3 rounded-none px-4 py-3 text-left text-sm font-medium ring-1 transition-all whitespace-normal justify-start",
									"disabled:cursor-default",
									!session.revealed && "active:scale-[0.98] hover:bg-muted/50",
									optionClass,
								)}
							>
								<span className="flex-1 leading-snug">{label}</span>
								{session.revealed && isCorrectOption && (
									<CheckCircle2 className="size-4 shrink-0 text-green-600 dark:text-green-400" />
								)}
								{session.revealed && isSelected && !isCorrectOption && (
									<XCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
								)}
							</Button>
						);
					})}
				</div>

				{session.revealed && <RatingButtons onRate={session.rate} />}
			</main>

			<BottomNav active="study" />
		</div>
	);
}

function RatingButtons({ onRate }: { onRate: (r: Rating) => void }) {
	const ratings: { rating: Rating; label: string; className: string }[] = [
		{
			rating: "again",
			label: "Nochmal",
			className:
				"border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900",
		},
		{
			rating: "hard",
			label: "Schwer",
			className:
				"border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-400 dark:hover:bg-orange-900",
		},
		{
			rating: "good",
			label: "Gut",
			className:
				"border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-400 dark:hover:bg-blue-900",
		},
		{
			rating: "easy",
			label: "Leicht",
			className:
				"border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-900 dark:bg-green-950 dark:text-green-400 dark:hover:bg-green-900",
		},
	];

	return (
		<div className="mt-auto pt-2">
			<p className="mb-2 text-center text-xs text-muted-foreground">
				Wie schwer war diese Frage?
			</p>
			<div className="grid grid-cols-4 gap-2">
				{ratings.map(({ rating, label, className }) => (
					<Button
						key={rating}
						onClick={() => onRate(rating)}
						className={cn(
							"h-auto rounded-none border px-2 py-2.5 text-xs font-medium transition-all active:scale-95 whitespace-normal",
							className,
						)}
					>
						{label}
					</Button>
				))}
			</div>
		</div>
	);
}

function CompletionScreen({
	correct,
	total,
	stateName,
	stateEmoji,
	onRestart,
	onStats,
}: {
	correct: number;
	total: number;
	stateName: string;
	stateEmoji: string;
	onRestart: () => void;
	onStats: () => void;
}) {
	const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
	const emoji = accuracy >= 80 ? "🎉" : accuracy >= 60 ? "👍" : "💪";

	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 pb-24">
			<div className="text-center">
				<p className="text-5xl">{emoji}</p>
				<h2 className="mt-3 text-xl font-semibold">Sitzung abgeschlossen!</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					{stateEmoji} {stateName}
				</p>
			</div>

			<div className="flex gap-6 text-center">
				<div>
					<p className="text-3xl font-bold tabular-nums">{accuracy}%</p>
					<p className="text-xs text-muted-foreground">Genauigkeit</p>
				</div>
				<div>
					<p className="text-3xl font-bold tabular-nums">{correct}</p>
					<p className="text-xs text-muted-foreground">Richtig</p>
				</div>
				<div>
					<p className="text-3xl font-bold tabular-nums">{total - correct}</p>
					<p className="text-xs text-muted-foreground">Falsch</p>
				</div>
			</div>

			<div className="flex w-full max-w-xs flex-col gap-2">
				<Button onClick={onRestart} className="w-full gap-2">
					<RotateCcw className="size-4" data-icon="inline-start" />
					Neue Sitzung starten
				</Button>
				<Button variant="outline" onClick={onStats} className="w-full">
					Zu den Statistiken
				</Button>
			</div>

			<BottomNav active="study" />
		</div>
	);
}
