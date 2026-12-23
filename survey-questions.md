# Survey: is the firing schedule right?

The text for the Google Form. The page fills in questions 2 and 3 automatically.

**Title:** Is the firing schedule right?

**Description:** Thank you for helping us check the firing schedules. Your settings and firing schedule are filled in from the page you came from. We read every response and compare them before we change anything in the tool.

## Questions

| # | Question | Type | Required |
|---|---|---|---|
| 1 | What is your response about? | Checkboxes | Yes |
| 2 | What settings did you use? | Paragraph | No |
| 3 | What did the firing schedule look like? | Paragraph | No |
| 4 | Is what the tool shows correct? | Multiple choice | Yes |
| 5 | What should it be instead? | Paragraph | No |
| 6 | How do you know? | Checkboxes | Yes |
| 7 | If you have tried it in a kiln: what happened to the glass? | Paragraph | No |
| 8 | How long have you been firing glass in a kiln? | Multiple choice | No |
| 9 | May we contact you about your response? If so, please enter your email address. | Short answer | No |

**Question 1, options**
- Size: radius or diameter, and the unit
- Top temperature
- Tack fuse temperatures
- Final cooling
- Something else

**Question 4, options**
- Yes, it is correct
- No, the value is too high
- No, the value is too low
- No, something else is wrong
- I am not sure

**Question 5, help text:** Please include the value and unit, for example 750 °C or 40 °C/h.

**Question 6, options**
- I have tried it in a kiln
- It is in the manufacturer's instructions
- I learned it on a course or from a colleague
- Other

**Question 7, help text:** For example, whether it cracked, came out too flat or did not fuse. Please mention which kiln you used.

**Question 8, options**
- Less than 1 year
- 1–5 years
- More than 5 years

## Connecting the form to the page

The form is already connected through `SURVEY_LINK` in `index.html`. Editing the text of a question keeps the connection. If you delete and recreate question 2 or 3, or make a new form, update the link:

1. Choose **Get pre-filled link** in the form's menu (⋮).
2. Type exactly `SETTINGS` in question 2 and `CURVE` in question 3. Leave the rest empty.
3. Copy the link and paste it in as `SURVEY_LINK`. The page replaces the two words with the user's own values.

## When answers come in

- Each answer is its own row. Do not overwrite older answers, even when they contradict each other.
- One answer can be about several points, so filter question 1 on "contains", not on an exact match.
- Temperatures are in the unit the user had chosen, so check whether an answer says °C or °F. `tables.json` is always in °C.
- Change `tables.json` only after someone has reviewed the answers.
- If answers are saved in the repo as `survey.json`, remove the email addresses first.
