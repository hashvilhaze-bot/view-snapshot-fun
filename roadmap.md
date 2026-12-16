# השביל הזה — roadmap

## Current
- [x] **להרחיב את עמודי בהוטן וטיבט** (16.12.2026)
  - לכל יעד שלושה פרקים, איור ושאלות נפוצות על תכנון הנסיעה. העמודים מקשרים לפרקים המתאימים במאמר על ההימלאיה ומזמינים לפנות לאוהד לבירור.
  - בספריית התוכן אפשר לערוך כל פרק וכל שאלה בנפרד. לפני שמפרסמים מועדי יציאה, מחירים או זמינות, יש לוודא את הפרטים עם אוהד ולבדוק מחדש את [דרישות הכניסה לבהוטן](https://bhutan.travel/visa) ואת [ההיתרים לטיבט](https://www.gov.uk/foreign-travel-advice/china/regional-risks).
  - מקורות לעדכון בהוטן כוללים את [מנזר טאקצאנג](https://bhutan.travel/adventure-experiences), [האקדמיה לטקסטיל](https://bhutan.travel/adventure_art), [עמק פונאקה](https://bhutan.travel/journal/editorial/bhutan-is-family-friendly) ו[מידע למטיילים](https://bhutan.travel/faqs).
  - בטיבט אפשר לעיין ב[מידע על אתרי להסה](https://whc.unesco.org/en/list/707/), [ציורי הקיר בפוטאלה](https://english.scio.gov.cn/chinavoices/2024-12/18/content_117615033.html), [אגם ימדרוק](https://www.lasa.gov.cn/lhasa/lsmj/202005/79834747dde3436f9f03f0d2f588fcda.shtml) ו[הנחיות ה־CDC לטיול בגובה](https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/high-altitude-travel-and-altitude-illness.html).

- [x] **לשדרג את עמוד ״קצת עליי״** (16.12.2026)
  - העמוד נפתח בהיכרות עם אוהד ובתמונה שלו. נוספו גלויה ממנסלו, איור רכס והזמנה לפנות דרך הטופס או בוואטסאפ.
  - בחירה בין שביל, סמטאות ואגם מציגה תמונה והצעה אישית עם קישור מתאים. הבחירה מקומית ואינה נשלחת לאוהד.
  - נבדקו החלפת ההצעות במקלדת וללא סקריפטים, ששת סעיפי השאלות והתשובות, הגדלת הכתב והפריסה בנייד ובמחשב.

- [x] **לחזק את הקול האישי של אוהד באתר, קודם כול בדף הבית** (משוב מאוהד, 16.12.2026)
  - דף הבית מציג טיולים בהימלאיה בהתאמה אישית ונפתח במילים ״הטיול שלכם מתחיל בכם.״ נשמר מקום לסיפור של אוהד ולמסלולים בנפאל, עם קישור לנפאל, בהוטן וטיבט.
  - אוהד מזמין את המטיילים לשתף בחלום ובדרך שבה הם אוהבים לטייל. אותו קול אישי ממשיך בעמודי התוכן, ב״קצת עליי״, בכפתורי ״כתבו לי בוואטסאפ״, בטפסים ובתודה שאחרי השליחה.
  - לפני שמזכירים פגישה ראשונה ללא תשלום או מתחייבים לזמני מענה, יש לברר עם אוהד מה הוא מציע בפועל.
  - הצילום החדש של אוהד ליד הנחל עבר שיפור בעזרת בינה מלאכותית ונשמר בשלושה גדלים לדף הבית, ל״קצת עליי״ ול״צור קשר״. המקור נשמר בנפרד.
  - נבדקו התוכן, הכפתורים, התפריט, השאלות והתשובות וחיתוך התמונה במחשב ובנייד.

- [x] Replace Ohad's photo on Home and About with the uploaded solo portrait crop only

## Done (round 3)
- Logo presence in header + tighter mobile menu with CTA
- Hero: open image, brand + "המסע מתחיל בך." + one-line offer + CTA
- Copy rewrite: "יש יותר מדרך אחת לפגוש את ההימלאיה", concrete language, clichés removed
- Unverifiable claims removed (no "כל לילה בבית חם")
- 27 original photos, 3–4 image gallery on every trek + experience page
- "שווה לדעת" insight boxes on treks, experiences, Nepal
- Match tool: 6 questions + reasons per direction

## Round 4 (upgrade brief)
- [x] Trek pages: "למי פחות מתאים", key points
- [x] Dedicated results view for "מה מתאים לי?" (not a list under the quiz)
- [x] Quick path for people who already know: /quote short request form
- [x] WhatsApp as a main action channel (prefilled message)
- [x] "נפאל בכמה רגעים" quick facts card (verified facts only)
- [x] "להכיר את נפאל" content layer: culture, food, festivals, a day on the trail, Manaslu vs Annapurna
- [x] Knowledge center: quick answers first, depth second
- [x] Contextual CTAs instead of one generic contact button
- [x] Trust: who accompanies in Israel / who runs it in Nepal (placeholders where unknown)
- [x] Mobile-first review of every page

## Round 5 — auth
- [x] Google Sign-In (Lovable Cloud) + /auth page + header state
- [x] Profile screen: name, photo, trip preferences (/profile)
- [x] Email + password UI on /auth — needs Email provider switched on in Cloud auth settings

## Round 6 — data spine & flow
- [x] Section renamed to "טרקים ולא רק" everywhere
- [x] 5 new trek directions (פון היל, מרדי הימאל, לנגטנג, סבב אנאפורנה, אברסט בייס קמפ) with photos
- [x] Numeric duration data (trek days + total days in Nepal) on every trek
- [x] Matching: hard filter by available days + flexibility question + ranked results + "what didn't fit"
- [x] Session memory: answers/viewed route flow into /quote ("מה שכבר ספרתם לנו")
- [x] Signed-in name & email prefilled in the quote form
- [x] Lead payload enriched (answers, recommendations, source) — same submission channel
- [x] Rafting expanded (טריסולי / בהוטה קושי / ארון)
- [x] English/LTR infrastructure built (src/lib/i18n.ts + useLocale, header/footer wired). Hebrew stays default; `ENGLISH_ENABLED = false` so no partial English is exposed. Flip it on once full EN copy exists.
- [x] Facts completed: rafting grades + seasons, gear list, walking hours, Tsum extension, Chitwan/yoga durations, festival timing
- [x] Lead integration left untouched by request (new webhook not connected to a Make scenario yet)
- [x] Quote form submissions forward form fields and trip context through the Make connection configured in the site vault.
- [x] Kathmandu spelling normalised to קטמנדו site-wide

## Still missing — needs client input (do not invent)
1. WhatsApp number (international format)
2. Phone number
3. Email address
4. Israel-side contact person: name + background
5. Nepal local partner: name + background
6. Make Scenario verified as receiving and processing leads (endpoint connected; scenario flow to be confirmed by client)

## סבב 7 — שכתוב, עיצוב ו-QA (הושלם)
- שכתוב טקסטים בעמוד הבית, נפאל, טרקים, מרכז הידע, בקשת הצעה, מי אנחנו ויצירת קשר.
- אחידות כפתורים: "בואו נמצא את השביל שלכם", "בואו נדבר על השביל שלכם", "לפרטי המסלול", "לקבלת הצעה למסלול", "לקריאת המדריך".
- שאלון בשלבים: מחוון התקדמות, שאלה אחת בכל שלב, חזרה אחורה בלי לאבד תשובות, שדה הערה/מגבלה אופציונלי, שמירה בין רענונים.
- מרכז הידע: כותרת "מרכז הידע למטיילים בנפאל", תמונה וזמן קריאה לכל מדריך.
- שם אחיד "סובב מנאסלו", מספרים וגבהים בכתיב מותאם לעברית, תפריט עם "מי אנחנו".
- לוגו גדול יותר בכותרת, אזור המשתמש הפך לאייקון דיסקרטי, ריווח אחיד בין מקטעים.
- QA: נייד ומחשב, כל העמודים 200, ללא שגיאות בקונסול.

## סבב 8 — שכתוב, "מי אנחנו" ו-QA (הושלם)
- הוסרו פתיחים מומצאים/קלישאיים ("בוקר אחד תפתחו דלת...", "תוכן לקרוא, גם בלי לתכנן טיול").
- עמוד הבית: "נפאל היא הרבה יותר מטרק", תהליך בשישה שלבים עד החזרה הביתה, מקטע "מי אנחנו" מחודש.
- עמוד נפאל: כותרת ופתיח חדשים, מקטע תרבות ואוכל מנוסח מחדש.
- עמוד "מי אנחנו" נבנה מחדש: "מעטפת אחת, מהרעיון הראשון ועד החזרה הביתה", שלושה כרטיסים (מכירים אתכם כאן / ניסיון מקומי בנפאל / אתכם לאורך כל הדרך), מקטע כהה ומורחב על סוכנות שלום, שישה שלבי ליווי, תמונות אותנטיות. הוסרו הכותרות "הצד הישראלי/הנפאלי".
- מונח אחיד "בתי תה" (הוסרו טיהאוס/לודג׳ים), כולל הסבר במרכז הידע.
- פוטר: ניגודיות גבוהה, טקסט גדול יותר, הפרדה בין וואטסאפ/טלפון/אימייל לכפתור ה-CTA.
- שאלון: "המסלול שנראה הכי מתאים לפי התשובות שלכם" + הבהרה שזו נקודת פתיחה לשיחה.
- עמודי מסלולים: מסך ראשון עם תמונה, כפתור "דברו איתנו על שילובים".
- רוחב תוכן הורחב במסכים גדולים, alt ללוגו: "השביל הזה — מסעות בהתאמה אישית בהימלאיה".
- QA: 360/390/1440 ללא גלילה אופקית, כל העמודים 200, אין שגיאות קונסול. הלידים ממשיכים לוובהוק של אוהד בלבד.

### נותר פתוח (דורש אימות/החלטה שלך)
- [x] תמונות אמיתיות של אוהד, בד נאת׳ רגמי וצוות שלום נוספו לעמוד "מי אנחנו"; אוהד והצוות מוצגים גם בעמוד הבית.
- אימות ש-Scenario ב-Make אכן מעבד את הלידים.

## מבנה רב-יעדי (בוצע)
- ניווט "יעדים" עם dropdown בדסקטופ וקיבוץ במובייל
- עמוד /destinations עם כרטיסי נפאל/בהוטן/טיבט
- מדריכי היכרות בכתובות /destinations/bhutan ו /destinations/tibet
- רישום יעדים ב-src/lib/destinations.ts להוספת יעדים בעתיד
- [ ] להוסיף סינון לפי יעד במרכז הידע כשיהיו מאמרים נפרדים לבהוטן ולטיבט.

## Pilot (stage 2)
- [x] Public renewal: promote approved home/chrome/design without changing lead delivery.
- [x] Canonical nine treks with factual itineraries, integrated extensions and old URL preservation.
- [x] Public metadata/canonicals/sitemap and desktop/mobile QA without real test submissions.
- [x] Public trek day selector, keyboard and no-JS itinerary, route legend, fluid shared layout, navigation icons and privacy notice.
- [x] Protected trek content editor with drafts, published revisions, preview and history. Access follows verified Google identities on the private editor list. Lead operations and the general visual page builder are separate future work.
- [x] Design pilot under /pilot, /pilot/treks/manaslu-circuit, /pilot/quote (noindex, simulated form, Pompei fonts)
- [x] Pilot only: shared footer, four extra photos, replaying GSAP, RTL text alignment.
- [x] Eight trek examples with sourced daily stages, local editor and single-source FAQ schema.
- [x] Verify desktop/mobile, all selections, local submission/editor, SSR and reduced motion.
- [x] Home photo refinement: 16px scroll depth and replaying wide-to-detail sequence; desktop/mobile and reduced-motion verified, existing pilot flows retained.
- [x] Pilot hero: three licensed daylight Nepal photos with attribution; automatic 6s switching, 0.8s fade, manual controls, pause/resume, reduced motion and visibility-change tested at 1280/390; copy/CTAs remain stable.
