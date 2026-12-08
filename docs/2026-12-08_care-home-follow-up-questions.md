# Rapha Rx: follow-up questions for care homes

**Date**: 2026-12-08
**Content Type**: Questions for care homes
**Follows**: "Rapha Rx: questions for care homes before launch" (2026-12-02), answers received 2026-12-08.
**Answered**: 2026-12-08, from `Downloads/2026-12-08_care-home-follow-up-questions.pdf`. Numbers match the answered copy.

Thank you for the answers.
They settled a lot: residents use their own phone or tablet, the day changes at midnight, the goal is 30 minutes three times a week, and study data goes only to the researcher and the development team.

A few answers raised new questions, and a few original questions are still open.
Each question below has our suggestion, so a "yes" is enough where you agree.
Questions marked **Must** block the launch if unanswered.

## A. The answers we want to check

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| A1 | Question 17 lists the research team, care home staff, doctors and family, then says data goes only to the researcher and the development team. Do staff, doctors and family see only what the app shows the resident on their own screen? | Decides whether we build anything for staff, doctors or family | Yes: they see the resident's own screen when sitting with them, and receive nothing from us | Must | We dont need to build anything for anyone, everyone will be fed data exports from amplitude |
| A3 | Are residents living in a care home, in a hospital, or at home? The answers mention patients, hospital staff and family | Decides who can help a resident, and where the tablet or phone is used | | Must | All |

## B. Playing time and reminders

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| B1 | Is one 30-minute session the three categories of 10 minutes each (Memory, then Attention, then Planning)? | This is how the app is built today | Yes | Must | Yea thats pretty much it |
| B2 | If a resident stops after 10 or 20 minutes, can they finish the rest later the same day? | The app keeps the day's progress until midnight today | Yes, until midnight | Should | Yep they can |
| B3 | Can a resident play more than three times a week? Do extra days count toward the study, or only as extra practice? | Sets what the study counts | Every day may count. The goal is three full sessions a week | Must | Yea sure |
| B4 | Should a week run Monday to Sunday? | Needed to measure "three times a week" | Monday to Sunday | Should | Yea mon to sunday |
| B5 | Who reminds residents to play: the app, care home staff, or family? | A web app's reminders do not reach every phone. iPhones show them only when the app is added to the home screen | The app reminds where the phone allows it. Staff or family remind the rest | Must | Separate Feature for Notifications - to be built |
| B6 | When should a reminder come, and how often? For example, at a set time on days they have not played yet that week | Too many reminders annoy residents | One reminder a day at a time the resident picks, only when the week's three sessions are not done | Should | Separate Feature for Notifications - to be built |
| B7 | If a resident stops playing for several days, who should notice and follow up? No report goes to the homes, so nobody there would know | Reminders alone may not bring someone back | The researcher sees it and contacts the home | Should | Internal analytics should trigger - to be built |
| B8 | Midnight in which time zone: the phone's own time, or India time for everyone? | A phone set to the wrong time zone would change the day at the wrong hour | Always India time | Should | Always indian time |
| B9 | A round still being played at midnight: does it count for the day it started? | Avoids splitting one round across two days | Yes, the day it started | Should | yea |

## C. Signup

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| C7 | Should signup still ask for age? | Fewer questions make signup easier | Keep it only if the research needs it | Should | Yes |
| C8 | What is the final "Recommended by" list: doctor names, hospital names, or both? Please send the list | Today it has two real names and two placeholders | | Must | Final list will be shared later, use placeholders given so far |
| C9 | Should the app record which care home or hospital each resident belongs to, apart from the doctor? | One doctor may cover several homes | Yes, picked at signup and fixed after | Should | No, there will just be one field |

## D. Help from staff or family

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| D1 | When a helper uses the hidden tap (4 taps top right), should that round still count toward the resident's 10 minutes? | Decides whether help uses up the resident's time | Yes, the time counts | Must | Helper System to reset the level is needed - to be built. Owner, 2026-12-08: helped time does not count toward the 10 minutes |
| D2 | Should a helped round count in the resident's scores? | A helped round shows the helper's skill, not the resident's | No. The round is kept but marked as helped | Must | Helper System to reset the level is needed - to be built. Owner, 2026-12-08: the helped round is left out of the scores |
| D3 | Should a helped round move the resident's level up? | A helper could raise the level beyond the resident | No, the level stays | Must | Helper System to reset the level is needed - to be built |
| D4 | "Regenerate a similar level": after helping, does the resident get a fresh puzzle of the same difficulty to try alone? | Confirms what the tap does | Yes | Should | Yea |
| D5 | Is the hidden tap for family as well as staff? | Residents at home have no staff with them | Yes, anyone helping | Should | Yes |
| D6 | What if a resident finds the hidden tap and uses it alone? | It could hide a resident's own rounds from their scores | Accept the risk; the researcher sees how often it is used | Should | Accept the risk and add to analytics |

## E. Phones, languages and research contact

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| E1 | Roughly what share of residents use an iPhone or iPad, and what share Android? | iPhones and iPads can delete the app's data after 7 days unused, unless it is added to the home screen | | Must | We can roughly gather the split between phones and tablets, ie 75% phones and 25% tablets. |
| E2 | May signup include a step to add the app to the home screen, with help from staff or family where needed? | Prevents the data loss above and makes reminders possible on iPhones | Yes | Must | Yes system to create home screen navigation feature - to be built |
| E3 | The answers mention Kannada and Tamil. The app is in English, Hindi and Kannada. Which languages are needed at launch? | Each new language needs translation and a native-speaker check | | Must | Current setup + tamil for launch |
| E4 | Some residents will play on mobile data. Is a download of about 23 MB on the first visit acceptable? | The games' pictures and sounds are downloaded once, then only changes after each update | Yes, ideally over wifi | Should | Yes ideally over wifi |
| E6 | Who on the research team can answer questions about the scores, and by when? | Four scoring questions are waiting on research | Name one person | Must | We will answer them after playing through |

## F. Keeping and deleting data

| # | Question | Why we ask | Our suggestion | Priority | Answer |
|---|---|---|---|---|---|
| F1 | In June 2028, should everything be deleted, including the anonymous play records the researcher has analysed? | A researcher's own copy may need to be kept longer | Delete our copies. The researcher keeps anonymised data under the study's own rules | Should | June 2030 is the new data deletion date |
| F2 | When a resident leaves the study before it ends, should their records be deleted then, or kept until June 2028? | We need a rule for each case | Kept until June 2028 unless they ask for deletion | Should | June 2030 is the new data deletion date |
