import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSelectedState } from "@/lib/storage";
import { Button } from "./ui/button";

export function BottomNav({ active }: { active: "study" | "stats" }) {
	const navigate = useNavigate();

	const handleStudyPress = () => {
		const sel = getSelectedState();
		if (sel) navigate({ to: "/study/$stateId", params: { stateId: sel } });
		else navigate({ to: "/", search: { change: false } });
	};

	return (
		<nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur">
			<div className="mx-auto flex max-w-lg">
				<Button
					variant={"link"}
					onClick={handleStudyPress}
					className={cn(
						"flex flex-1 flex-col items-center gap-1 py-3 text-[10px] font-medium transition-colors h-auto",
						active === "study"
							? "text-foreground"
							: "text-muted-foreground hover:text-foreground",
					)}
				>
					<BookOpen className="size-5" />
					<span>Lernen</span>
				</Button>
				<Link
					to="/stats"
					className="flex flex-1 flex-col items-center gap-1 py-3 text-[10px] font-medium transition-colors"
					activeProps={{ className: "text-foreground" }}
					inactiveProps={{
						className: "text-muted-foreground hover:text-foreground",
					}}
				>
					<BarChart3 className="size-5" />
					<span>Statistiken</span>
				</Link>
			</div>
		</nav>
	);
}
