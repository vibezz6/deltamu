import { redirect } from "next/navigation";

/**
 * /notes/review — consolidated into the single review home at /review.
 *
 * Note-reviewing now lives behind one door: /review is the due-items drill.
 * This route stays only as a tiny static redirect so existing links and
 * bookmarks never 404. The redirect touches no Supabase, so it is safe
 * offline and signed-out.
 */
export default function NotesReviewRedirect() {
  redirect("/review");
}
