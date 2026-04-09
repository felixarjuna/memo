import { useState, useCallback, useMemo } from "react";
import type { Question } from "@/lib/questions";
import { isImageQuestion } from "@/lib/questions";
import type { Rating } from "@/lib/srs";
import { scheduleCard, DEFAULT_CARD_STATE, isDue } from "@/lib/srs";
import { loadAppData, saveAppData, addSession } from "@/lib/storage";

const SESSION_SIZE = 20;

function buildQueue(questions: Question[]): Question[] {
	if (typeof window === "undefined") return [];
	const data = loadAppData();
	const due: Question[] = [];
	const newCards: Question[] = [];

	for (const q of questions) {
		const card = data.cards[q.question_number];
		if (!card || (card.reps === 0 && card.lapses === 0)) {
			newCards.push(q);
		} else if (isDue(card)) {
			due.push(q);
		}
	}

	return [...due, ...newCards].slice(0, SESSION_SIZE);
}

export function useStudySession(
	questions: Question[],
	stateId: string,
	stateName: string,
) {
	const [queue] = useState<Question[]>(() => buildQueue(questions));
	const [index, setIndex] = useState(0);
	const [selected, setSelected] = useState<string | null>(null);
	const [revealed, setRevealed] = useState(false);
	const [correct, setCorrect] = useState(0);
	const [total, setTotal] = useState(0);
	const [done, setDone] = useState(queue.length === 0);

	const startTime = useMemo(() => Date.now(), []);
	const current = queue[index];
	const isImage = current ? isImageQuestion(current) : false;
	const isCorrect = revealed && selected === current?.answer;
	const questionPosition = current
		? questions.findIndex((q) => q.question_number === current.question_number) + 1
		: 0;
	const totalQuestions = questions.length;

	const selectAnswer = useCallback(
		(option: string) => {
			if (revealed) return;
			setSelected(option);
			setRevealed(true);
		},
		[revealed],
	);

	const rate = useCallback(
		(rating: Rating) => {
			if (!current || !revealed) return;

			const wasCorrect = selected === current.answer;
			const newTotal = total + 1;
			const newCorrect = correct + (wasCorrect ? 1 : 0);

			// Update SRS
			const data = loadAppData();
			const prev = data.cards[current.question_number] ?? {
				...DEFAULT_CARD_STATE,
			};
			data.cards[current.question_number] = scheduleCard(prev, rating);
			data.lastStateId = stateId;
			saveAppData(data);

			if (index >= queue.length - 1) {
				addSession({
					id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
					date: Date.now(),
					stateId,
					stateName,
					total: newTotal,
					correct: newCorrect,
					duration: Date.now() - startTime,
				});
				setTotal(newTotal);
				setCorrect(newCorrect);
				setDone(true);
			} else {
				setTotal(newTotal);
				setCorrect(newCorrect);
				setIndex((i) => i + 1);
				setSelected(null);
				setRevealed(false);
			}
		},
		[
			current,
			revealed,
			selected,
			total,
			correct,
			index,
			queue.length,
			stateId,
			stateName,
			startTime,
		],
	);

	return {
		queue,
		current,
		index,
		selected,
		revealed,
		isCorrect,
		isImage,
		correct,
		total,
		done,
		selectAnswer,
		rate,
		totalCards: queue.length,
		questionPosition,
		totalQuestions,
		progress:
			queue.length > 0
				? ((index + (revealed ? 1 : 0)) / queue.length) * 100
				: 0,
	};
}
