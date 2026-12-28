import { get } from "./state";
/** Picks the text for the current language. */
export const L = (ar: string, en: string) => (get().en ? en : ar);
export const QUESTIONS: Record<string, [string, string]> = {
  urgency: ["ماذا يحدث لو انتظرت ساعة قبل النشر؟", "What would happen if you waited an hour before sharing?"],
  fear: ["لو حذفت الكلمات المخيفة، ماذا يبقى من الخبر؟", "Take the frightening words out. What is left of the story?"],
  secret: ["كيف عرف الكاتب شيئا «لا أحد» يعرفه؟", "How did the writer learn what “nobody” knows?"],
  authority: ["من هؤلاء الخبراء بالاسم؟ وأين نشروا كلامهم؟", "Who are these experts, by name? Where did they publish it?"],
  absolute: ["هل تعرف حالة واحدة لا يصح فيها هذا الكلام؟", "Can you think of one case where this is not true?"],
  bait: ["من يدفع ثمن هذه الهدية؟ وماذا يأخذ منك؟", "Who pays for this gift, and what do they get from you?"],
  chain: ["لماذا يهم الكاتب أن تنشره أنت بالذات؟", "Why does the writer need you to pass it on?"],
  source: ["أين يمكن لشخص آخر أن يتأكد من هذه الأرقام؟", "Where could someone else check these numbers?"],
  feel: ["ماذا شعرت أول ما قرأته؟ ومن يستفيد من هذا الشعور؟", "What did you feel first? Who gains from that feeling?"],
  who: ["من كتب هذا، وماذا يريد منك أن تفعل؟", "Who wrote this, and what do they want you to do?"],
};
