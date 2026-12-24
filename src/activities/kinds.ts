/** What kind of thing it is, in the player's words. The codes are ours. */
const KIND: Record<string, string> = {
  MINI_SIM: "Run it yourself",
  DRAG_MATCH: "Match them up",
  MCQ_FEEDBACK: "Quick questions",
  SORT_ORDER: "Put them in order",
  SPOT_IT: "Spot what's wrong",
  STORY_CHOICE: "A short story",
  DECISION_TREE: "A story with choices",
  CASE_STUDY: "A case to work out",
  OPEN_TEXT_AI: "In your own words",
  DIAGNOSE: "Find the problem",
  BUILD_PLAN: "Make a plan",
  DEFEND_PITCH: "Make your case",
};
export const kindOf = (activityType: string): string => KIND[activityType] ?? "An activity";
